import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { BlockerFunction } from 'react-router';
import { useBlocker, useLocation, useNavigate } from 'react-router';
import { useNotificationStore } from '@/stores';

type ConfirmationVariant = 'danger' | 'primary' | 'secondary';

export type UnsavedChangesDialog = {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  variant?: ConfirmationVariant;
};

export type UseUnsavedChangesGuardOptions = {
  enabled?: boolean;
  shouldBlock: boolean | BlockerFunction;
  dialog: UnsavedChangesDialog;
};

// React Router cannot block a POP to a location it did not create (the user edits the hash
// directly). This listener must be installed before the router so it runs first.
let manualHashHandler: ((event: PopStateEvent) => void) | null = null;
let manualHashGuardInstalled = false;

export function installManualHashGuard() {
  if (manualHashGuardInstalled || typeof window === 'undefined') return;
  manualHashGuardInstalled = true;
  window.addEventListener('popstate', (event) => manualHashHandler?.(event));
}

export function useUnsavedChangesGuard(options: UseUnsavedChangesGuardOptions) {
  const { enabled = true, shouldBlock, dialog } = options;
  const { showConfirmation } = useNotificationStore();
  const lastBlockedRef = useRef<string>('');
  const allowNextNavigationUntilRef = useRef(0);
  const allowNextNavigationKeyRef = useRef('');
  const location = useLocation();
  const navigate = useNavigate();

  const allowNextNavigation = useCallback(() => {
    // Allow one programmatic navigation after successful save.
    // A short window is used to avoid stale flags lingering when no navigation happens.
    allowNextNavigationUntilRef.current = Date.now() + 2_000;
    allowNextNavigationKeyRef.current = '';
  }, []);

  const allowNavigationTo = useCallback((nextLocationKey: string) => {
    allowNextNavigationUntilRef.current = Date.now() + 2_000;
    allowNextNavigationKeyRef.current = nextLocationKey;
  }, []);

  const shouldBlockFunction = useCallback<BlockerFunction>(
    (args) => {
      if (!enabled) return false;
      const now = Date.now();

      if (allowNextNavigationUntilRef.current > now) {
        const nextKey = `${args.nextLocation.pathname}${args.nextLocation.search}${args.nextLocation.hash}`;
        if (!allowNextNavigationKeyRef.current) {
          allowNextNavigationKeyRef.current = nextKey;
        }
        if (allowNextNavigationKeyRef.current === nextKey) {
          return false;
        }
      } else if (allowNextNavigationUntilRef.current !== 0) {
        allowNextNavigationUntilRef.current = 0;
        allowNextNavigationKeyRef.current = '';
      }

      return typeof shouldBlock === 'function' ? shouldBlock(args) : shouldBlock;
    },
    [enabled, shouldBlock]
  );

  const blocker = useBlocker(shouldBlockFunction);

  useEffect(() => {
    if (allowNextNavigationUntilRef.current === 0) return;
    allowNextNavigationUntilRef.current = 0;
    allowNextNavigationKeyRef.current = '';
  }, [location.key]);

  const blockedKey = useMemo(() => {
    if (blocker.state !== 'blocked' || !blocker.location) return '';
    return `${blocker.location.pathname}${blocker.location.search}${blocker.location.hash}`;
  }, [blocker.location, blocker.state]);

  useEffect(() => {
    if (blocker.state !== 'blocked') {
      lastBlockedRef.current = '';
      return;
    }

    if (!blockedKey || lastBlockedRef.current === blockedKey) {
      return;
    }
    lastBlockedRef.current = blockedKey;

    showConfirmation({
      title: dialog.title,
      message: dialog.message,
      confirmText: dialog.confirmText,
      cancelText: dialog.cancelText,
      variant: dialog.variant ?? 'danger',
      onConfirm: () => blocker.proceed(),
      onCancel: () => blocker.reset(),
    });
  }, [blockedKey, blocker, dialog, showConfirmation]);

  // Manual hash edits: restore the previous URL and ask before letting the router move.
  const shouldBlockRef = useRef(shouldBlockFunction);
  const locationRef = useRef(location);
  const dialogRef = useRef(dialog);
  useEffect(() => {
    shouldBlockRef.current = shouldBlockFunction;
    locationRef.current = location;
    dialogRef.current = dialog;
  });
  useEffect(() => {
    if (!enabled) return;
    const handler = (event: PopStateEvent) => {
      const state = event.state as { idx?: unknown } | null;
      if (state && typeof state.idx === 'number') return;
      const raw = window.location.hash.replace(/^#/, '') || '/';
      const nextUrl = new URL(raw, 'http://local');
      const current = locationRef.current;
      const nextLocation = {
        pathname: nextUrl.pathname,
        search: nextUrl.search,
        hash: nextUrl.hash,
        state: null,
        key: 'default',
      };
      if (nextLocation.pathname === current.pathname && nextLocation.search === current.search) {
        return;
      }
      const blocked = shouldBlockRef.current({
        currentLocation: current,
        nextLocation,
        historyAction: 'POP' as never,
      });
      if (!blocked) return;
      event.stopImmediatePropagation();
      const target = `${nextLocation.pathname}${nextLocation.search}${nextLocation.hash}`;
      window.history.replaceState(
        window.history.state,
        '',
        `#${current.pathname}${current.search}${current.hash}`
      );
      const d = dialogRef.current;
      showConfirmation({
        title: d.title,
        message: d.message,
        confirmText: d.confirmText,
        cancelText: d.cancelText,
        variant: d.variant ?? 'danger',
        onConfirm: () => {
          allowNavigationTo(target);
          void navigate(target);
        },
      });
    };
    manualHashHandler = handler;
    return () => {
      if (manualHashHandler === handler) manualHashHandler = null;
    };
  }, [allowNavigationTo, enabled, navigate, showConfirmation]);

  return { allowNextNavigation, allowNavigationTo };
}
