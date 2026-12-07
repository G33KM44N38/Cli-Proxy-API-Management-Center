import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { fuzzyScore, moveIndex } from '@/utils/keyboardShortcuts';
import './CommandPalette.scss';

export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  icon?: ReactNode;
  /** Shortcut keys shown on the right, e.g. ['G', 'D'] or ['⌘', 'B']. */
  keys?: string[];
  keywords?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  commands: PaletteCommand[];
  onClose: () => void;
}

export function ShortcutKeys({ keys, then }: { keys: string[]; then?: string }) {
  return (
    <span className="shortcut-keys" aria-hidden="true">
      {keys.map((key, index) => (
        <span key={`${key}-${index}`} className="shortcut-keys-item">
          {index > 0 && then ? <span className="shortcut-keys-then">{then}</span> : null}
          <kbd>{key}</kbd>
        </span>
      ))}
    </span>
  );
}

export function CommandPalette({ open, commands, onClose }: CommandPaletteProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const listId = useId();

  const results = useMemo(() => {
    if (!query.trim()) return commands;
    return commands
      .map((command) => ({
        command,
        score: Math.max(
          fuzzyScore(query, command.label),
          fuzzyScore(query, `${command.group} ${command.label} ${command.keywords ?? ''}`) - 50
        ),
      }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.command);
  }, [commands, query]);

  useEffect(() => {
    if (!open) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setActiveIndex(0);
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(frame);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const active = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    active?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, results]);

  if (!open) return null;

  const runCommand = (command: PaletteCommand | undefined) => {
    if (!command) return;
    onClose();
    command.run();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const ctrlNav = event.ctrlKey && !event.metaKey;
    if (event.key === 'ArrowDown' || (ctrlNav && (event.key === 'n' || event.key === 'j'))) {
      event.preventDefault();
      setActiveIndex((current) => moveIndex(current, 1, results.length));
    } else if (event.key === 'ArrowUp' || (ctrlNav && (event.key === 'p' || event.key === 'k'))) {
      event.preventDefault();
      setActiveIndex((current) => moveIndex(current, -1, results.length));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(results.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      runCommand(results[activeIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  };

  let lastGroup = '';
  const activeId = results[activeIndex] ? `${listId}-${results[activeIndex].id}` : undefined;

  return createPortal(
    <div className="command-palette-overlay" onMouseDown={onClose}>
      <div
        className="command-palette"
        role="dialog"
        aria-modal="true"
        aria-label={t('shortcuts.palette_title')}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="command-palette-search">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="m10.5 10.5 3 3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <input
            ref={inputRef}
            className="command-palette-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('shortcuts.palette_placeholder')}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            spellCheck={false}
            autoComplete="off"
          />
          <kbd>Esc</kbd>
        </div>
        <div className="command-palette-list" id={listId} role="listbox" ref={listRef}>
          {results.length === 0 ? (
            <div className="command-palette-empty">{t('shortcuts.palette_empty')}</div>
          ) : (
            results.map((command, index) => {
              const showGroup = command.group !== lastGroup;
              lastGroup = command.group;
              return (
                <div key={command.id}>
                  {showGroup ? (
                    <div className="command-palette-group" role="presentation">
                      {command.group}
                    </div>
                  ) : null}
                  <div
                    id={`${listId}-${command.id}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    data-active={index === activeIndex}
                    className="command-palette-item"
                    onMouseMove={() => {
                      if (index !== activeIndex) setActiveIndex(index);
                    }}
                    onClick={() => runCommand(command)}
                  >
                    <span className="command-palette-item-icon">{command.icon}</span>
                    <span className="command-palette-item-label">{command.label}</span>
                    {command.keys ? (
                      <ShortcutKeys
                        keys={command.keys}
                        then={
                          command.keys.length > 1 && command.keys[0] === 'G'
                            ? t('shortcuts.then')
                            : undefined
                        }
                      />
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
        <div className="command-palette-footer" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {t('shortcuts.footer_navigate')}
          </span>
          <span>
            <kbd>↵</kbd> {t('shortcuts.footer_run')}
          </span>
          <span>
            <kbd>?</kbd> {t('shortcuts.footer_all')}
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}
