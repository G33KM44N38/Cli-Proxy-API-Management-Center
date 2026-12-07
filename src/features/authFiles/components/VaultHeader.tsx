import { useTranslation } from 'react-i18next';
import { ShortcutKeys } from '@/components/layout/CommandPalette';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { IconRefreshCw, IconUpload } from '@/components/ui/icons';
import styles from './VaultHeader.module.scss';

export type VaultHeaderProps = {
  totalCount: number;
  activeCount: number;
  problemCount: number;
  loading: boolean;
  refreshing: boolean;
  uploading: boolean;
  disableControls: boolean;
  onUpload: () => void;
  onRefresh: () => void;
  refreshingCredentials?: boolean;
  credentialRefreshDisabled?: boolean;
  onRefreshCredentials?: () => void;
};

/** Compact page header: title, muted counts, and right-aligned actions. */
export function VaultHeader(props: VaultHeaderProps) {
  const {
    totalCount,
    activeCount,
    problemCount,
    loading,
    refreshing,
    uploading,
    disableControls,
    onUpload,
    onRefresh,
    refreshingCredentials = false,
    credentialRefreshDisabled = false,
    onRefreshCredentials,
  } = props;
  const { t } = useTranslation();

  return (
    <header className={styles.header}>
      <div className={styles.copy}>
        <h1 className={styles.title}>{t('auth_files.title')}</h1>
        <p className={styles.meta}>
          <span>{t('auth_files.meta_total', { count: totalCount })}</span>
          <span className={styles.metaDot} aria-hidden="true">
            ·
          </span>
          <span className={styles.metaItem}>
            <i
              className={`${styles.dot} ${activeCount > 0 ? styles.dotActive : ''}`}
              aria-hidden="true"
            />
            {t('auth_files.meta_active', { count: activeCount })}
          </span>
          {problemCount > 0 && (
            <>
              <span className={styles.metaDot} aria-hidden="true">
                ·
              </span>
              <span className={styles.metaItem}>
                <i className={`${styles.dot} ${styles.dotProblem}`} aria-hidden="true" />
                {t('auth_files.meta_problem', { count: problemCount })}
              </span>
            </>
          )}
        </p>
      </div>
      <div className={styles.actions} data-reveal>
        {onRefreshCredentials && (
          <button
            type="button"
            className={styles.ghostAction}
            onClick={onRefreshCredentials}
            disabled={
              disableControls || loading || refreshingCredentials || credentialRefreshDisabled
            }
          >
            {refreshingCredentials ? <LoadingSpinner size={14} /> : <IconRefreshCw size={14} />}
            {t('auth_files.refresh_all_button')}
          </button>
        )}
        <button
          type="button"
          className={styles.secondaryAction}
          onClick={onRefresh}
          disabled={loading || refreshing}
          title={`${t('common.refresh')} (R)`}
        >
          <IconRefreshCw size={14} className={refreshing ? styles.spinning : undefined} />
          {t('common.refresh')}
          <ShortcutKeys keys={['R']} />
        </button>
        <button
          type="button"
          className={styles.primaryAction}
          onClick={onUpload}
          disabled={disableControls || uploading}
          title={`${t('auth_files.upload_button')} (C)`}
        >
          {uploading ? <LoadingSpinner size={14} /> : <IconUpload size={14} />}
          {t('auth_files.upload_button')}
          <ShortcutKeys keys={['C']} />
        </button>
      </div>
    </header>
  );
}
