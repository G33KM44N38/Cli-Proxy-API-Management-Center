import { useCallback, useEffect, useRef, useState, useLayoutEffect } from 'react';
import { isEditableTarget, isPlainKey, type KeyLike } from '@/utils/keyboardShortcuts';

export type ListNavAction =
  { type: 'move'; index: number } | { type: 'open'; index: number } | { type: 'clear' } | null;

/**
 * Pure key resolver for list navigation. J/ArrowDown and K/ArrowUp move without
 * wrapping (as in Linear), Enter opens the active row, Escape clears focus.
 */
export function resolveListNavKey(
  event: KeyLike,
  activeIndex: number,
  length: number
): ListNavAction {
  if (!isPlainKey(event) || event.shiftKey || isEditableTarget(event.target)) return null;
  if (length <= 0) return null;
  const key = event.key;
  if (key === 'j' || key === 'J' || key === 'ArrowDown') {
    return { type: 'move', index: activeIndex < 0 ? 0 : Math.min(activeIndex + 1, length - 1) };
  }
  if (key === 'k' || key === 'K' || key === 'ArrowUp') {
    return { type: 'move', index: activeIndex < 0 ? length - 1 : Math.max(activeIndex - 1, 0) };
  }
  if (key === 'Enter') return activeIndex >= 0 ? { type: 'open', index: activeIndex } : null;
  if (key === 'Escape') return activeIndex >= 0 ? { type: 'clear' } : null;
  return null;
}

interface UseListKeyboardNavOptions<T> {
  items: T[];
  getKey: (item: T) => string;
  onOpen?: (item: T) => void;
  enabled?: boolean;
}

export interface ListRowProps {
  'data-kb-active': boolean;
  onMouseEnter: () => void;
  ref: (el: HTMLElement | null) => void;
}

/** J/K + Enter + Esc navigation for a page list; renders focus via data-kb-active. */
export function useListKeyboardNav<T>({
  items,
  getKey,
  onOpen,
  enabled = true,
}: UseListKeyboardNavOptions<T>) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, HTMLElement>());
  const scrollOnChange = useRef(false);
  const latest = useRef({ items, getKey, onOpen, activeKey });
  useLayoutEffect(() => {
    latest.current = { items, getKey, onOpen, activeKey };
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const handler = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const { items: list, getKey: keyOf, onOpen: open, activeKey: current } = latest.current;
      const index = current === null ? -1 : list.findIndex((item) => keyOf(item) === current);
      const action = resolveListNavKey(event, index, list.length);
      if (!action) return;
      if (action.type === 'open' && !open) return;
      event.preventDefault();
      if (action.type === 'move') {
        scrollOnChange.current = true;
        setActiveKey(keyOf(list[action.index]));
      } else if (action.type === 'open') {
        open?.(list[action.index]);
      } else {
        setActiveKey(null);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [enabled]);

  // Drop focus when the active row disappears (filtering, deletion).
  useEffect(() => {
    if (activeKey !== null && !items.some((item) => getKey(item) === activeKey)) {
      setActiveKey(null);
    }
  }, [items, getKey, activeKey]);

  useEffect(() => {
    if (!scrollOnChange.current || activeKey === null) return;
    scrollOnChange.current = false;
    rowRefs.current.get(activeKey)?.scrollIntoView({ block: 'nearest' });
  }, [activeKey]);

  const getRowProps = useCallback(
    (item: T): ListRowProps => {
      const key = getKey(item);
      return {
        'data-kb-active': key === activeKey,
        onMouseEnter: () => setActiveKey(key),
        ref: (el) => {
          if (el) rowRefs.current.set(key, el);
          else rowRefs.current.delete(key);
        },
      };
    },
    [activeKey, getKey]
  );

  return { activeKey, setActiveKey, getRowProps };
}
