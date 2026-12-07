import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useNotificationStore } from '@/stores';
import { isMacPlatform, isModKey, modKeyLabel } from '@/utils/keyboardShortcuts';

async function runConfirm(
  onConfirm: () => unknown,
  actions: {
    setConfirmationLoading: (loading: boolean) => void;
    hideConfirmation: () => void;
  }
) {
  try {
    actions.setConfirmationLoading(true);
    await onConfirm();
    actions.hideConfirmation();
  } catch (error) {
    // The calling component reports specific errors.
    console.error('Confirmation action failed:', error);
  } finally {
    actions.setConfirmationLoading(false);
  }
}

export function ConfirmationModal() {
  const { t } = useTranslation();
  const confirmation = useNotificationStore((state) => state.confirmation);
  const hideConfirmation = useNotificationStore((state) => state.hideConfirmation);
  const setConfirmationLoading = useNotificationStore((state) => state.setConfirmationLoading);

  const { isOpen, isLoading, options } = confirmation;

  // Cmd/Ctrl+Enter confirms, as in Linear dialogs.
  useEffect(() => {
    if (!isOpen) return undefined;
    const handler = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || !isModKey(event, 'enter')) return;
      event.preventDefault();
      const state = useNotificationStore.getState();
      const { isLoading: busy, options: current } = state.confirmation;
      if (busy || !current) return;
      void runConfirm(current.onConfirm, state);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen]);

  if (!isOpen || !options) {
    return null;
  }

  const {
    title,
    message,
    onConfirm,
    onCancel,
    confirmText,
    cancelText,
    variant = 'primary',
  } = options;

  const handleConfirm = () => runConfirm(onConfirm, { setConfirmationLoading, hideConfirmation });

  const handleCancel = () => {
    if (isLoading) {
      return;
    }
    if (onCancel) {
      onCancel();
    }
    hideConfirmation();
  };

  const confirmHint = `${modKeyLabel(isMacPlatform())}↵`;

  return (
    <Modal
      open={isOpen}
      onClose={handleCancel}
      title={title}
      closeDisabled={isLoading}
      width={440}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={handleCancel} disabled={isLoading}>
            {cancelText || t('common.cancel')}
          </Button>
          <Button
            variant={variant}
            size="sm"
            onClick={handleConfirm}
            loading={isLoading}
            title={confirmHint}
          >
            {confirmText || t('common.confirm')}
            <kbd className="confirmation-kbd" aria-hidden="true">
              {confirmHint}
            </kbd>
          </Button>
        </>
      }
    >
      {typeof message === 'string' ? <p style={{ margin: 0 }}>{message}</p> : <div>{message}</div>}
    </Modal>
  );
}
