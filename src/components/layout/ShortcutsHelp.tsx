import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { ShortcutKeys } from './CommandPalette';

export interface ShortcutSection {
  title: string;
  rows: Array<{ label: string; keys: string[]; sequence?: boolean }>;
}

interface ShortcutsHelpProps {
  open: boolean;
  sections: ShortcutSection[];
  onClose: () => void;
}

export function ShortcutsHelp({ open, sections, onClose }: ShortcutsHelpProps) {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === '?') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="shortcuts-overlay" onMouseDown={onClose}>
      <div
        ref={panelRef}
        className="shortcuts-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="shortcuts-header">
          <h2 id="shortcuts-title">{t('shortcuts.help_title')}</h2>
          <kbd>Esc</kbd>
        </div>
        <div className="shortcuts-body">
          {sections.map((section) => (
            <section className="shortcuts-section" key={section.title}>
              <h3>{section.title}</h3>
              {section.rows.map((row) => (
                <div className="shortcuts-row" key={row.label}>
                  <span>{row.label}</span>
                  <ShortcutKeys
                    keys={row.keys}
                    then={row.sequence ? t('shortcuts.then') : undefined}
                  />
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
