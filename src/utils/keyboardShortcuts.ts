/**
 * Keyboard shortcut primitives shared by the shell, the command palette and pages.
 * Pure functions so they stay testable without a DOM.
 */

export interface KeyLike {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  target?: EventTarget | null;
}

/** Sequence prefix for "go to" navigation, as in Linear (G then a letter). */
export const GO_PREFIX = 'g';
/** Delay after the prefix during which the second key completes the sequence. */
export const SEQUENCE_TIMEOUT_MS = 1200;

export interface GoShortcut {
  key: string;
  path: string;
}

/** Route shortcuts reachable with G then the key. */
export const GO_SHORTCUTS: GoShortcut[] = [
  { key: 'd', path: '/' },
  { key: 'p', path: '/ai-providers' },
  { key: 'a', path: '/auth-files' },
  { key: 'o', path: '/oauth' },
  { key: 'q', path: '/quota' },
  { key: 'l', path: '/logs' },
  { key: 'c', path: '/config' },
  { key: 'x', path: '/plugins' },
  { key: 's', path: '/plugin-store' },
  { key: 'i', path: '/system' },
];

export function goShortcutForPath(path: string): string | undefined {
  return GO_SHORTCUTS.find((item) => item.path === path)?.key;
}

interface EditableLike {
  tagName?: string;
  isContentEditable?: boolean;
  type?: string;
  closest?: (selector: string) => unknown;
}

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'range',
  'color',
  'file',
]);

/** True when key presses belong to a text field rather than to global shortcuts. */
export function isEditableTarget(target: EventTarget | null | undefined): boolean {
  const el = target as EditableLike | null | undefined;
  if (!el || typeof el !== 'object') return false;
  if (el.isContentEditable) return true;
  const tag = (el.tagName ?? '').toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return !NON_TEXT_INPUT_TYPES.has((el.type ?? 'text').toLowerCase());
  if (typeof el.closest === 'function' && el.closest('.cm-editor')) return true;
  return false;
}

/** Plain single-key press: no Cmd/Ctrl/Alt (Shift allowed for "?"). */
export function isPlainKey(event: KeyLike): boolean {
  return !event.metaKey && !event.ctrlKey && !event.altKey;
}

export function isModKey(event: KeyLike, key: string): boolean {
  return (
    Boolean(event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    event.key.toLowerCase() === key.toLowerCase()
  );
}

export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const platform =
    (navigator as unknown as { userAgentData?: { platform?: string } }).userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    '';
  return /(Mac|iPhone|iPod|iPad)/i.test(platform);
}

export function modKeyLabel(isMac: boolean): string {
  return isMac ? '⌘' : 'Ctrl';
}

/**
 * Tracks the "G then X" sequence. Feed every plain key press; it returns the
 * matching path once the sequence completes, otherwise null.
 */
export function createGoSequence(now: () => number = Date.now) {
  let armedAt: number | null = null;
  return {
    isArmed(): boolean {
      return armedAt !== null && now() - armedAt <= SEQUENCE_TIMEOUT_MS;
    },
    reset() {
      armedAt = null;
    },
    feed(key: string): { consumed: boolean; path: string | null } {
      const lower = key.toLowerCase();
      if (armedAt !== null && now() - armedAt <= SEQUENCE_TIMEOUT_MS) {
        armedAt = null;
        const match = GO_SHORTCUTS.find((item) => item.key === lower);
        return { consumed: true, path: match ? match.path : null };
      }
      armedAt = null;
      if (lower === GO_PREFIX) {
        armedAt = now();
        return { consumed: true, path: null };
      }
      return { consumed: false, path: null };
    },
  };
}

/** Case-insensitive fuzzy score: all query characters in order. Higher is better; -1 is no match. */
export function fuzzyScore(query: string, text: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = text.toLowerCase();
  const direct = t.indexOf(q);
  if (direct !== -1) return 1000 - direct * 2 - (t.length - q.length) * 0.1;
  let score = 0;
  let ti = 0;
  let streak = 0;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found === -1) return -1;
    streak = found === ti ? streak + 1 : 0;
    score += 10 + streak * 5 - (found - ti);
    ti = found + 1;
  }
  return score;
}

/** Moves a list selection index with wrap-around. */
export function moveIndex(current: number, delta: number, length: number): number {
  if (length <= 0) return -1;
  if (current < 0) return delta > 0 ? 0 : length - 1;
  return (((current + delta) % length) + length) % length;
}
