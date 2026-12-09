import React from 'react';
import { Badge, Box, Card, Dropdown, FormField, Input, InputArea, NumberInput, Text, ToggleSwitch } from '@wix/design-system';
import type { Plan } from '../../../../../lib/engine/types';
import type { SettingsInput } from '../../../../../lib/schemas';

export interface SectionProps {
  value: SettingsInput;
  update: (patch: Partial<SettingsInput>) => void;
  plan: Plan;
}

export const ProBadge = () => (
  <Badge size="tiny" skin="premium">
    Pro
  </Badge>
);

export const proLabel = (text: string, plan: Plan, isPro: boolean): React.ReactNode =>
  isPro && plan !== 'pro' ? (
    <Box gap="SP1" verticalAlign="middle" inline>
      {text}
      <ProBadge />
    </Box>
  ) : (
    text
  );

/* ------------------------------------------------------------------ */
/* Layout primitives                                                   */
/* ------------------------------------------------------------------ */

/** A titled settings card with an icon, a one-line description and an optional header action. */
export const SettingsCard = ({
  id,
  icon,
  title,
  description,
  suffix,
  children,
}: {
  id: string;
  icon: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  suffix?: React.ReactNode;
  children?: React.ReactNode;
}) => (
  <section id={id} className="ds-settings-card" aria-labelledby={`${id}-title`}>
    <Card>
      <div className="ds-settings-card__header">
        <span className="ds-settings-card__icon" aria-hidden="true">
          {icon}
        </span>
        <div className="ds-settings-card__heading">
          <h2 id={`${id}-title`} className="ds-settings-card__title">
            {title}
          </h2>
          {description && <p className="ds-settings-card__desc">{description}</p>}
        </div>
        {suffix && <div className="ds-settings-card__suffix">{suffix}</div>}
      </div>
      {children && <div className="ds-settings-card__body">{children}</div>}
    </Card>
  </section>
);

/** A labelled group of rows inside a card. */
export const SettingGroup = ({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) => (
  <div className="ds-setting-group">
    {title && <h3 className="ds-setting-group__title">{title}</h3>}
    <div className="ds-setting-group__rows">{children}</div>
  </div>
);

/** Label and description on the left, control on the right. Stacks on narrow screens. */
export const SettingRow = ({
  label,
  description,
  htmlFor,
  children,
  wide,
}: {
  label: React.ReactNode;
  description?: React.ReactNode;
  htmlFor?: string;
  children: React.ReactNode;
  /** Give the control column more room (lists, editors). */
  wide?: boolean;
}) => (
  <div className={`ds-setting-row${wide ? ' ds-setting-row--wide' : ''}`}>
    <div className="ds-setting-row__text">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="ds-setting-row__label">
          {label}
        </label>
      ) : (
        <span className="ds-setting-row__label">{label}</span>
      )}
      {description && <span className="ds-setting-row__desc">{description}</span>}
    </div>
    <div className="ds-setting-row__control">{children}</div>
  </div>
);

/** A full-width block: heading and description above an editor. */
export const SettingBlock = ({
  label,
  description,
  children,
}: {
  label: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div className="ds-setting-block">
    <div className="ds-setting-row__text">
      <span className="ds-setting-row__label">{label}</span>
      {description && <span className="ds-setting-row__desc">{description}</span>}
    </div>
    <div className="ds-setting-block__body">{children}</div>
  </div>
);

export const MutedNote = ({ children }: { children: React.ReactNode }) => (
  <Text size="small" secondary>
    {children}
  </Text>
);

/* ------------------------------------------------------------------ */
/* Field rows                                                          */
/* ------------------------------------------------------------------ */

export const ToggleField = ({
  label,
  checked,
  onChange,
  disabled,
  info,
  action,
}: {
  label: React.ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  info?: React.ReactNode;
  action?: React.ReactNode;
}) => {
  const id = React.useId();
  const toggle = <ToggleSwitch id={id} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />;
  return (
    <SettingRow label={label} description={info} htmlFor={id}>
      {action ? (
        <Box direction="vertical" align="right" gap="SP2">
          {toggle}
          {action}
        </Box>
      ) : toggle}
    </SettingRow>
  );
};

export const NumberField = ({
  label,
  value,
  onChange,
  min,
  max,
  step,
  disabled,
  info,
  suffix,
}: {
  label: React.ReactNode;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  info?: React.ReactNode;
  /** Unit shown after the input, e.g. "min". */
  suffix?: string;
}) => {
  const id = React.useId();
  return (
    <SettingRow label={label} description={info} htmlFor={id}>
      <Box gap="SP2" verticalAlign="middle">
        <Box width="140px">
          <NumberInput
            id={id}
            value={value}
            min={min}
            max={max}
            step={step ?? 1}
            disabled={disabled}
            onChange={(v) => onChange(v === null ? min : Math.min(max, Math.max(min, v)))}
          />
        </Box>
        {suffix && (
          <Text size="small" secondary>
            {suffix}
          </Text>
        )}
      </Box>
    </SettingRow>
  );
};

/** Text inputs keep the label on top: they are wide and carry a character counter. */
export const TextField = ({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  maxLength,
  disabled,
}: {
  label: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  maxLength: number;
  disabled?: boolean;
}) => (
  <FormField label={label} charCount={maxLength - value.length}>
    {multiline ? (
      <InputArea value={value} maxLength={maxLength} rows={3} disabled={disabled} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    ) : (
      <Input value={value} maxLength={maxLength} disabled={disabled} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    )}
  </FormField>
);

export function SelectField<T extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled,
  info,
  width = '320px',
}: {
  label: React.ReactNode;
  value: T;
  options: ReadonlyArray<{ id: T; label: string }>;
  onChange: (v: T) => void;
  disabled?: boolean;
  info?: React.ReactNode;
  width?: string;
}) {
  return (
    <SettingRow label={label} description={info}>
      <Box width={width} maxWidth="100%">
        <Dropdown
          selectedId={value}
          disabled={disabled}
          popoverProps={{ appendTo: 'window' }}
          options={options.map((o) => ({ id: o.id, value: o.label }))}
          onSelect={(option) => {
            const picked = options.find((o) => o.id === option.id);
            if (picked) onChange(picked.id);
          }}
        />
      </Box>
    </SettingRow>
  );
}
