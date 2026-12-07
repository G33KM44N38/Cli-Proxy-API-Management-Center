import { describe, expect, test } from 'bun:test';
import {
  createGoSequence,
  fuzzyScore,
  goShortcutForPath,
  isEditableTarget,
  isModKey,
  isPlainKey,
  moveIndex,
  SEQUENCE_TIMEOUT_MS,
} from '../src/utils/keyboardShortcuts';

describe('createGoSequence', () => {
  test('G then a mapped key resolves to its route', () => {
    let now = 0;
    const seq = createGoSequence(() => now);
    expect(seq.feed('g')).toEqual({ consumed: true, path: null });
    now = 200;
    expect(seq.feed('p')).toEqual({ consumed: true, path: '/ai-providers' });
    expect(seq.isArmed()).toBe(false);
  });

  test('an unmapped second key is swallowed without navigating', () => {
    const seq = createGoSequence(() => 0);
    seq.feed('g');
    expect(seq.feed('z')).toEqual({ consumed: true, path: null });
  });

  test('the sequence expires after the timeout', () => {
    let now = 0;
    const seq = createGoSequence(() => now);
    seq.feed('g');
    now = SEQUENCE_TIMEOUT_MS + 1;
    expect(seq.feed('p')).toEqual({ consumed: false, path: null });
  });

  test('keys without the prefix are not consumed', () => {
    const seq = createGoSequence(() => 0);
    expect(seq.feed('j')).toEqual({ consumed: false, path: null });
  });
});

describe('key helpers', () => {
  test('isEditableTarget recognises text fields only', () => {
    expect(isEditableTarget({ tagName: 'INPUT', type: 'text' } as unknown as EventTarget)).toBe(
      true
    );
    expect(
      isEditableTarget({ tagName: 'INPUT', type: 'checkbox' } as unknown as EventTarget)
    ).toBe(false);
    expect(isEditableTarget({ tagName: 'TEXTAREA' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });

  test('modifier detection', () => {
    expect(isModKey({ key: 'k', metaKey: true }, 'k')).toBe(true);
    expect(isModKey({ key: 'K', ctrlKey: true }, 'k')).toBe(true);
    expect(isModKey({ key: 'k' }, 'k')).toBe(false);
    expect(isPlainKey({ key: '?', shiftKey: true })).toBe(true);
    expect(isPlainKey({ key: 'r', metaKey: true })).toBe(false);
  });

  test('goShortcutForPath maps routes back to keys', () => {
    expect(goShortcutForPath('/')).toBe('d');
    expect(goShortcutForPath('/nope')).toBeUndefined();
  });

  test('fuzzyScore ranks substring matches above scattered ones', () => {
    expect(fuzzyScore('quo', 'Quota Management')).toBeGreaterThan(
      fuzzyScore('qm', 'Quota Management')
    );
    expect(fuzzyScore('xyz', 'Quota Management')).toBe(-1);
  });

  test('moveIndex wraps around', () => {
    expect(moveIndex(-1, 1, 3)).toBe(0);
    expect(moveIndex(-1, -1, 3)).toBe(2);
    expect(moveIndex(2, 1, 3)).toBe(0);
    expect(moveIndex(0, -1, 3)).toBe(2);
    expect(moveIndex(0, 1, 0)).toBe(-1);
  });
});
