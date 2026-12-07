import { describe, expect, test } from 'bun:test';
import { resolveListNavKey } from '../src/hooks/useListKeyboardNav';

describe('resolveListNavKey', () => {
  test('J and ArrowDown move down without wrapping', () => {
    expect(resolveListNavKey({ key: 'j' }, -1, 3)).toEqual({ type: 'move', index: 0 });
    expect(resolveListNavKey({ key: 'ArrowDown' }, 0, 3)).toEqual({ type: 'move', index: 1 });
    expect(resolveListNavKey({ key: 'j' }, 2, 3)).toEqual({ type: 'move', index: 2 });
  });

  test('K and ArrowUp move up, starting from the last row', () => {
    expect(resolveListNavKey({ key: 'k' }, -1, 3)).toEqual({ type: 'move', index: 2 });
    expect(resolveListNavKey({ key: 'ArrowUp' }, 0, 3)).toEqual({ type: 'move', index: 0 });
  });

  test('Enter opens and Escape clears only with an active row', () => {
    expect(resolveListNavKey({ key: 'Enter' }, 1, 3)).toEqual({ type: 'open', index: 1 });
    expect(resolveListNavKey({ key: 'Enter' }, -1, 3)).toBeNull();
    expect(resolveListNavKey({ key: 'Escape' }, 1, 3)).toEqual({ type: 'clear' });
    expect(resolveListNavKey({ key: 'Escape' }, -1, 3)).toBeNull();
  });

  test('ignores modifiers, editable targets and empty lists', () => {
    expect(resolveListNavKey({ key: 'j', metaKey: true }, 0, 3)).toBeNull();
    expect(resolveListNavKey({ key: 'J', shiftKey: true }, 0, 3)).toBeNull();
    expect(resolveListNavKey({ key: 'j', target: { tagName: 'INPUT' } as never }, 0, 3)).toBeNull();
    expect(resolveListNavKey({ key: 'j' }, -1, 0)).toBeNull();
    expect(resolveListNavKey({ key: 'x' }, 0, 3)).toBeNull();
  });
});
