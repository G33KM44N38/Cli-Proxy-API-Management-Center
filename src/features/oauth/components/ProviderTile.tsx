import { useId, useState, type CSSProperties } from 'react';
import { IconExternalLink, IconPlus } from '@/components/ui/icons';
import type { ListRowProps } from '@/hooks/useListKeyboardNav';
import type { ProviderFlowState } from '../hooks/useOAuthFlows';
import { BrandGlyph } from './BrandGlyph';
import styles from './ProviderTile.module.scss';

/** First-screen tile cascade: starts after the header (140ms), 30ms stagger, capped at 360ms. */
const TILE_BASE_DELAY_MS = 140;
const TILE_STAGGER_MS = 30;
const TILE_MAX_DELAY_MS = 360;

export interface ProviderTileProps {
  label: string;
  caption: string;
  icon: string;
  index: number;
  status?: ProviderFlowState['status'];
  statusLabel?: string;
  /** Sponsor variant: larger card, brand accent, persistent sign-up pill. */
  sponsor?: { url: string; label: string };
  onOpen: () => void;
  /** Keyboard list navigation (J/K/Enter) row props. */
  rowProps?: ListRowProps;
}

/**
 * Provider tile: the whole tile is clickable (stretched button) and starts login in the dialog.
 * The caption describes the login method, or live status while a login is in progress, so
 * background progress stays visible with the dialog closed. The sponsor sign-up pill is a
 * separate focus target above the stretched layer.
 */
export function ProviderTile({
  label,
  caption,
  icon,
  index,
  status,
  statusLabel,
  sponsor,
  onOpen,
  rowProps,
}: ProviderTileProps) {
  const captionId = useId();
  // Capture the delay on mount so later re-renders (status polling) do not replay the entrance
  const [enterDelay] = useState(
    () => `${Math.min(TILE_BASE_DELAY_MS + index * TILE_STAGGER_MS, TILE_MAX_DELAY_MS)}ms`
  );

  return (
    <div
      className={sponsor ? `${styles.tile} ${styles.sponsor}` : styles.tile}
      data-status={status ?? 'idle'}
      data-kb-active={rowProps?.['data-kb-active'] ? 'true' : undefined}
      onMouseEnter={rowProps?.onMouseEnter}
      ref={rowProps?.ref}
      style={{ '--tile-delay': enterDelay } as CSSProperties}
    >
      <span className={styles.glyph}>
        <BrandGlyph src={icon} size={sponsor ? 40 : 20} className={styles.glyphImage} />
      </span>
      <span className={styles.text}>
        <button
          type="button"
          className={styles.main}
          onClick={onOpen}
          aria-haspopup="dialog"
          aria-describedby={captionId}
        >
          {label}
        </button>
        <span className={styles.caption} id={captionId}>
          {status && statusLabel ? (
            <span className={styles.status}>
              <span className={styles.statusDot} aria-hidden="true" />
              {statusLabel}
            </span>
          ) : (
            <span className={styles.captionText}>{caption}</span>
          )}
        </span>
      </span>
      {sponsor && (
        <a
          className={styles.sponsorLink}
          href={sponsor.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {sponsor.label}
          <IconExternalLink size={12} aria-hidden="true" />
        </a>
      )}
      <span className={styles.trail} aria-hidden="true">
        <IconPlus size={15} />
      </span>
    </div>
  );
}
