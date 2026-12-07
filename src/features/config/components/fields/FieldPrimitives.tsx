import type { ReactNode } from 'react';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { configFieldDomId } from '../../searchIndex';
import styles from './Field.module.scss';

/** Pulse highlight class for search jumps (attached/removed by useFieldJump). */
export const FIELD_HIGHLIGHT_CLASS: string = styles.fieldHighlightActive;

/**
 * Scope root for form control overrides (.form-group/.input/...). SectionCard content
 * mounts it automatically; add it manually when rendering form blocks elsewhere (e.g. modals).
 */
export const FIELDS_ROOT_CLASS: string = styles.fieldsRoot;

export type ToggleRowProps = {
  title: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
};

export function ToggleRow({ title, description, checked, disabled, onChange }: ToggleRowProps) {
  return (
    <div className={styles.toggleRow}>
      <div className={styles.toggleCopy}>
        <div className={styles.toggleTitle}>{title}</div>
        {description ? <div className={styles.toggleDescription}>{description}</div> : null}
      </div>
      <ToggleSwitch checked={checked} onChange={onChange} disabled={disabled} ariaLabel={title} />
    </div>
  );
}

export function FieldGrid({ children }: { children: ReactNode }) {
  return <div className={styles.fieldGrid}>{children}</div>;
}

export function FieldStack({ children }: { children: ReactNode }) {
  return <div className={styles.fieldStack}>{children}</div>;
}

export function Divider() {
  return <div className={styles.divider} />;
}

// Stable, stateless anchor around a searchable field. Search jumps target its DOM id
// (see searchIndex.ts) and the highlight pulse is applied to it imperatively.
// `wide` is kept for compatibility; fields render as full-width rows.
export function FieldAnchor({
  fieldId,
  wide = false,
  children,
}: {
  fieldId: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      id={configFieldDomId(fieldId)}
      className={`${styles.fieldAnchor} ${wide ? styles.fieldAnchorWide : ''}`}
    >
      {children}
    </div>
  );
}

/** Bordered field group. The title is optional. */
export function FieldGroup({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.group}>
      {title ? (
        <div className={styles.groupHeader}>
          <h3 className={styles.groupTitle}>{title}</h3>
          {description ? <p className={styles.groupDescription}>{description}</p> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}

/** Standalone group heading (e.g. Claude / Codex header sections). */
export function FieldGroupHeading({ title }: { title: string }) {
  return (
    <div className={styles.groupHeader}>
      <h3 className={styles.groupTitle}>{title}</h3>
    </div>
  );
}

export function FieldShell({
  label,
  labelId,
  htmlFor,
  hint,
  hintId,
  error,
  errorId,
  children,
}: {
  label: string;
  labelId?: string;
  htmlFor?: string;
  hint?: string;
  hintId?: string;
  error?: string;
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.fieldShell}>
      <label id={labelId} htmlFor={htmlFor} className={styles.fieldLabel}>
        {label}
      </label>
      {children}
      {error ? (
        <div id={errorId} className="error-box">
          {error}
        </div>
      ) : null}
      {hint ? (
        <div id={hintId} className={styles.fieldHint}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

/** Standalone hint line outside FieldShell. */
export function FieldHint({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div id={id} className={styles.fieldHint}>
      {children}
    </div>
  );
}

/** Host for the "disabled" pill to the right of numeric inputs. */
export function FieldControl({ children }: { children: ReactNode }) {
  return <div className={styles.fieldControl}>{children}</div>;
}

/** Inline pill inside FieldControl. */
export function InlinePill({ children }: { children: ReactNode }) {
  return <span className={styles.inlinePill}>{children}</span>;
}
