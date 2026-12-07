import { useState, type CSSProperties } from 'react';
import { getAuthFileRefreshKey } from '@/features/authFiles/manualRefresh';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SelectionCheckbox } from '@/components/ui/SelectionCheckbox';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import {
  IconDownload,
  IconInfo,
  IconModelCluster,
  IconRefreshCw,
  IconSettings,
  IconTrash2,
} from '@/components/ui/icons';
import { ProviderStatusBar } from '@/components/providers/ProviderStatusBar';
import type { AuthFileItem } from '@/types';
import { statusBarDataFromRecentRequests } from '@/utils/recentRequests';
import { formatFileSize } from '@/utils/format';
import {
  formatModified,
  getAuthFileStatusMessage,
  hasAuthFileStatusWarning,
  getTypeLabel,
  isRuntimeOnlyAuthFile,
  normalizeProviderKey,
  supportsAuthFileManualRefresh,
  type AuthFileQuotaFilter,
  type ResolvedTheme,
} from '@/features/authFiles/constants';
import { deriveAuthFileIdentity } from '@/features/authFiles/identity';
import { resolveAuthFileQuotaType } from '@/features/authFiles/logic';
import type { AuthFileStatusBarData } from '@/features/authFiles/hooks/useAuthFilesStatusBarCache';
import { AuthFileQuotaSection } from '@/features/authFiles/components/AuthFileQuotaSection';
import { AuthFileCooldownSection } from './AuthFileCooldownSection';
import type { ListRowProps } from '@/hooks/useListKeyboardNav';
import styles from './AuthFileCard.module.scss';

export type AuthFileCardProps = {
  file: AuthFileItem;
  compact: boolean;
  selected: boolean;
  resolvedTheme: ResolvedTheme;
  disableControls: boolean;
  deleting: string | null;
  statusUpdating: Record<string, boolean>;
  manualRefreshing: Record<string, boolean>;
  cooldownResetting: Record<string, boolean>;
  quotaFilterType: AuthFileQuotaFilter;
  statusBarCache: Map<string, AuthFileStatusBarData>;
  /** One-shot entrance delay for the first render; null/undefined disables it. */
  entranceDelayMs?: number | null;
  onShowModels: (file: AuthFileItem) => void;
  onDownload: (name: string) => void;
  onManualRefresh: (file: AuthFileItem) => void;
  onCooldownReset: (file: AuthFileItem) => void;
  onOpenPrefixProxyEditor: (file: AuthFileItem) => void;
  onDelete: (name: string) => void;
  onToggleStatus: (file: AuthFileItem, enabled: boolean) => void;
  onToggleSelect: (name: string) => void;
  /** Keyboard navigation row props from useListKeyboardNav. */
  rowProps?: ListRowProps;
};

export function AuthFileCard(props: AuthFileCardProps) {
  const { t } = useTranslation();
  const {
    file,
    compact,
    selected,
    disableControls,
    deleting,
    statusUpdating,
    manualRefreshing,
    cooldownResetting,
    quotaFilterType,
    statusBarCache,
    entranceDelayMs,
    onShowModels,
    onDownload,
    onManualRefresh,
    onCooldownReset,
    onOpenPrefixProxyEditor,
    onDelete,
    onToggleStatus,
    onToggleSelect,
    rowProps,
  } = props;

  const isRuntimeOnly = isRuntimeOnlyAuthFile(file);
  const providerKey = normalizeProviderKey(String(file.type ?? file.provider ?? 'unknown'));
  const isAistudio = providerKey === 'aistudio';
  const showModelsButton = !isRuntimeOnly || isAistudio;
  const showManualRefreshButton = !isRuntimeOnly && supportsAuthFileManualRefresh(providerKey);
  const isManualRefreshing = manualRefreshing[getAuthFileRefreshKey(file)] === true;
  const typeLabel = getTypeLabel(t, providerKey);

  const quotaType = resolveAuthFileQuotaType(file, quotaFilterType);
  const showQuotaLayout = Boolean(quotaType) && !isRuntimeOnly && !compact;

  const successCount = file.successCount ?? 0;
  const failureCount = file.failureCount ?? 0;
  const authIndexKey = typeof file.authIndex === 'string' ? file.authIndex : null;
  const isCooldownResetting = Boolean(authIndexKey && cooldownResetting[authIndexKey]);
  const statusData =
    (authIndexKey && statusBarCache.get(authIndexKey)) ||
    statusBarDataFromRecentRequests(file.recentRequests ?? []);

  const rawStatusMessage = getAuthFileStatusMessage(file);
  const hasStatusWarning = hasAuthFileStatusWarning(file);

  const priorityValue = Number.isSafeInteger(file.priority) ? file.priority : undefined;
  const weightValue = Number.isSafeInteger(file.weight) ? file.weight : undefined;
  const noteValue = typeof file.note === 'string' ? file.note.trim() : '';
  // Primary text is the account (email/project id); the file name is secondary.
  const identity = deriveAuthFileIdentity(file);

  const isUnavailable = file.unavailable === true;
  const statusState = file.disabled
    ? 'disabled'
    : isUnavailable
      ? 'problem'
      : hasStatusWarning
        ? 'warning'
        : 'ok';

  // Capture the entrance delay once on mount so a later null does not cut the animation.
  const [mountEntranceDelayMs] = useState<number | null>(entranceDelayMs ?? null);
  const rowClasses = [
    styles.row,
    compact ? styles.rowCompact : '',
    selected ? styles.rowSelected : '',
    file.disabled === true ? styles.rowDisabled : '',
    mountEntranceDelayMs != null ? styles.rowEnter : '',
  ]
    .filter(Boolean)
    .join(' ');
  const rowStyle =
    mountEntranceDelayMs != null
      ? ({ '--card-delay': `${mountEntranceDelayMs}ms` } as CSSProperties)
      : undefined;

  const showWarning = Boolean(rawStatusMessage && hasStatusWarning);
  const hasDetails = showWarning || Boolean(file.cooldownSnapshot) || showQuotaLayout;

  return (
    <article
      className={rowClasses}
      style={rowStyle}
      data-kb-active={rowProps?.['data-kb-active'] ? 'true' : undefined}
      onMouseEnter={rowProps?.onMouseEnter}
      ref={rowProps?.ref}
    >
      <div className={styles.main}>
        <header className={styles.lead}>
          {!isRuntimeOnly ? (
            <SelectionCheckbox
              checked={selected}
              onChange={() => onToggleSelect(file.name)}
              className={styles.selection}
              ariaLabel={t('auth_files.card_select', { name: file.name })}
              title={t('auth_files.card_select', { name: file.name })}
            />
          ) : null}
        </header>
        <i
          className={`${styles.statusDot} ${styles[`status_${statusState}`]}`}
          title={showWarning ? rawStatusMessage : undefined}
          aria-hidden="true"
        />
        <span className={styles.provider} title={typeLabel}>
          <span className={styles.providerLabel}>{typeLabel}</span>
        </span>

        <h3 className={styles.identity}>
          <button
            type="button"
            className={`${styles.account} ${identity.kind === 'fileName' ? styles.accountMono : ''}`}
            title={identity.fullName}
            onClick={() => onOpenPrefixProxyEditor(file)}
            disabled={disableControls || isManualRefreshing}
          >
            {identity.primary}
          </button>
          {!compact && identity.secondary && (
            <span className={styles.fileName} title={identity.fullName}>
              {identity.secondary}
            </span>
          )}
          {!compact && noteValue && (
            <span className={styles.note} title={noteValue}>
              {noteValue}
            </span>
          )}
          {isRuntimeOnly && (
            <span className={styles.runtimeLabel}>{t('auth_files.type_virtual')}</span>
          )}
        </h3>

        <div className={styles.health} title={t('auth_files.card_requests')}>
          <span className={styles.counts}>
            <span
              className={successCount > 0 ? styles.countOk : undefined}
              title={t('stats.success')}
            >
              {successCount}
            </span>
            <span className={styles.countSep}>/</span>
            <span
              className={failureCount > 0 ? styles.countFail : undefined}
              title={t('stats.failure')}
            >
              {failureCount}
            </span>
          </span>
          {!compact && <ProviderStatusBar statusData={statusData} styles={styles} />}
        </div>

        <div className={styles.meta}>
          {priorityValue !== undefined && (
            <span className={styles.chip} title={t('auth_files.priority_hint')}>
              {t('auth_files.priority_display')} {priorityValue}
            </span>
          )}
          {weightValue !== undefined && (
            <span className={styles.chip} title={t('auth_files.weight_tooltip')}>
              {t('auth_files.weight_display')} {weightValue}
            </span>
          )}
          <span
            className={styles.modified}
            title={`${t('auth_files.file_modified')} · ${file.size ? formatFileSize(file.size) : '-'}`}
          >
            {formatModified(file)}
          </span>
        </div>

        <div className={styles.actions}>
          {showModelsButton && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onShowModels(file)}
              className={styles.iconButton}
              title={t('auth_files.models_button')}
              aria-label={t('auth_files.models_button')}
              disabled={disableControls}
            >
              <IconModelCluster size={14} />
            </Button>
          )}
          {!isRuntimeOnly && (
            <>
              {showManualRefreshButton && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onManualRefresh(file)}
                  className={styles.iconButton}
                  title={t('auth_files.manual_refresh_button')}
                  aria-label={t('auth_files.manual_refresh_button')}
                  disabled={
                    disableControls ||
                    file.disabled ||
                    statusUpdating[getAuthFileRefreshKey(file)] === true ||
                    isManualRefreshing
                  }
                >
                  {isManualRefreshing ? <LoadingSpinner size={14} /> : <IconRefreshCw size={14} />}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDownload(file.name)}
                className={styles.iconButton}
                title={t('auth_files.download_button')}
                aria-label={t('auth_files.download_button')}
                disabled={disableControls}
              >
                <IconDownload size={14} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onOpenPrefixProxyEditor(file)}
                className={styles.iconButton}
                title={`${t('auth_files.prefix_proxy_button')} (Enter)`}
                aria-label={t('auth_files.prefix_proxy_button')}
                disabled={disableControls || isManualRefreshing}
              >
                <IconSettings size={14} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(file.name)}
                className={`${styles.iconButton} ${styles.iconButtonDanger}`}
                title={t('auth_files.delete_button')}
                aria-label={t('auth_files.delete_button')}
                disabled={disableControls || deleting === file.name || isManualRefreshing}
              >
                {deleting === file.name ? <LoadingSpinner size={14} /> : <IconTrash2 size={14} />}
              </Button>
            </>
          )}
        </div>

        <footer className={styles.toggle}>
          {!isRuntimeOnly && (
            <ToggleSwitch
              ariaLabel={t('auth_files.card_toggle', { name: file.name })}
              checked={!file.disabled}
              disabled={
                disableControls ||
                statusUpdating[getAuthFileRefreshKey(file)] === true ||
                isManualRefreshing
              }
              onChange={(value) => onToggleStatus(file, value)}
            />
          )}
        </footer>
      </div>

      {hasDetails && (
        <div className={styles.details}>
          {showWarning && (
            <div className={styles.warning} title={rawStatusMessage}>
              <IconInfo className={styles.warningIcon} size={13} />
              <span>{rawStatusMessage}</span>
            </div>
          )}
          <AuthFileCooldownSection
            snapshot={file.cooldownSnapshot}
            resetting={isCooldownResetting}
            resetDisabled={
              disableControls ||
              statusUpdating[getAuthFileRefreshKey(file)] === true ||
              isManualRefreshing
            }
            onReset={authIndexKey ? () => onCooldownReset(file) : undefined}
          />
          {showQuotaLayout && quotaType && (
            <AuthFileQuotaSection
              file={file}
              quotaType={quotaType}
              disableControls={disableControls}
            />
          )}
        </div>
      )}
    </article>
  );
}
