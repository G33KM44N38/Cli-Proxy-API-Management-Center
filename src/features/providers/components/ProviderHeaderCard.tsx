import { useTranslation } from 'react-i18next';
import { ShortcutKeys } from '@/components/layout/CommandPalette';
import { IconLoader2, IconPlus, IconRefreshCw } from '@/components/ui/icons';
import styles from './ProviderHeaderCard.module.scss';

interface ProviderHeaderCardProps {
  title?: string;
  totalActive: number;
  totalResources: number;
  providerFamilies: number;
  updatedAtLabel: string;
  isFetching?: boolean;
  isNewDisabled?: boolean;
  showNewAction?: boolean;
  showSummary?: boolean;
  newLabel?: string;
  variant?: 'quickStart';
  onRefresh: () => void;
  onNew: () => void;
}

export function ProviderHeaderCard({
  title,
  totalActive,
  totalResources,
  providerFamilies,
  updatedAtLabel,
  isFetching = false,
  isNewDisabled = false,
  showNewAction = true,
  showSummary = true,
  newLabel,
  onRefresh,
  onNew,
}: ProviderHeaderCardProps) {
  const { t } = useTranslation();
  const refreshLabel = isFetching
    ? t('providersPage.actions.syncing')
    : t('providersPage.actions.refresh');
  const createLabel = newLabel ?? t('providersPage.actions.new');

  return (
    <section className={styles.card}>
      <div className={styles.titleArea}>
        <h1 className={styles.title}>{title ?? t('providersPage.header.title')}</h1>
        {showSummary ? (
          <p className={styles.meta}>
            <span className={styles.metaStrong}>
              {t('providersPage.header.activeResources', {
                active: totalActive,
                total: totalResources,
              })}
            </span>
            <span className={styles.metaSep} aria-hidden="true">
              ·
            </span>
            <span>{t('providersPage.header.providerFamilies', { count: providerFamilies })}</span>
            <span className={styles.metaSep} aria-hidden="true">
              ·
            </span>
            <span>{t('providersPage.header.updatedAt', { time: updatedAtLabel })}</span>
          </p>
        ) : null}
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onRefresh}
          disabled={isFetching}
          aria-label={refreshLabel}
          title={`${refreshLabel} (R)`}
        >
          <span className={`${styles.btnIcon} ${isFetching ? styles.spin : ''}`.trim()}>
            {isFetching ? <IconLoader2 size={14} /> : <IconRefreshCw size={14} />}
          </span>
          <span>{refreshLabel}</span>
        </button>
        {showNewAction ? (
          <button
            type="button"
            className={`btn btn-primary ${styles.primary}`}
            onClick={onNew}
            disabled={isNewDisabled}
            title={`${createLabel} (C)`}
          >
            <IconPlus size={14} />
            <span>{createLabel}</span>
            <ShortcutKeys keys={['C']} />
          </button>
        ) : null}
      </div>
    </section>
  );
}
