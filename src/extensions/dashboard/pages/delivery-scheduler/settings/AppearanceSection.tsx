import React from 'react';
import { ColorInput, FormField, Input, SegmentedToggle, TextButton } from '@wix/design-system';
import { ChevronDown, ChevronUp } from '@wix/wix-ui-icons-common/lazy';
import { MESSAGE_KEYS, MESSAGES_EN, TARGET_LOCALES } from '../../../../../lib/i18n/messages';
import { LANGUAGES, type SupportedLocale } from '../../../../../lib/i18n/languages';
import { DATE_STYLES, FONT_FAMILIES, HOUR_CYCLES, SLOT_STYLES, type Appearance } from '../../../../../lib/schemas';
import { NumberField, SelectField, SettingBlock, SettingGroup, SettingRow, ToggleField, proLabel, type SectionProps } from './fields';
import { useDashboardI18n } from '../LanguageContext';

const toHex = (color: string | object): string | null =>
  typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : null;

export const AppearanceSection = ({ value, update, plan }: SectionProps) => {
  const { t, setLocale } = useDashboardI18n();
  const a = value.appearance;
  const setA = (patch: Partial<Appearance>) => update({ appearance: { ...a, ...patch } });
  const trans = value.translations;

  const colorFields: Array<[keyof Appearance, string]> = [
    ['textColor', t('settings.colorText')],
    ['backgroundColor', t('settings.colorBg')],
    ['borderColor', t('settings.colorBorder')],
    ['accentColor', t('settings.colorAccent')],
    ['accentTextColor', t('settings.colorAccentText')],
  ];

  const handleLanguageChange = (newLocale: string) => {
    update({ translations: { ...trans, defaultLocale: newLocale } });
    if (TARGET_LOCALES.includes(newLocale as SupportedLocale)) {
      void setLocale(newLocale as SupportedLocale);
    }
  };

  return (
    <>
      <SettingGroup title={t('settings.groupTypography')}>
        <SelectField
          label={t('settings.font')}
          info={t('settings.fontNote')}
          value={a.fontFamily}
          options={FONT_FAMILIES.map((f) => ({ id: f, label: f }))}
          onChange={(fontFamily) => setA({ fontFamily })}
          width="260px"
        />
        <NumberField label={t('settings.fontSize')} value={a.fontSize} min={12} max={22} onChange={(fontSize) => setA({ fontSize })} />
        <SettingRow label={t('settings.fontWeight')}>
          <SegmentedToggle size="small" selected={String(a.fontWeight)} onClick={(_: unknown, w: string) => setA({ fontWeight: Number(w) as Appearance['fontWeight'] })}>
            {[400, 500, 600, 700].map((w) => (
              <SegmentedToggle.Button key={w} value={String(w)}>
                {String(w)}
              </SegmentedToggle.Button>
            ))}
          </SegmentedToggle>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('settings.groupColors')}>
        <ToggleField
          label={t('settings.customColors')}
          checked={a.useCustomColors}
          onChange={(useCustomColors) => setA({ useCustomColors })}
          info={t('settings.customColorsDesc')}
        />
        {a.useCustomColors && (
          <div className="ds-color-grid">
            {colorFields.map(([key, text]) => (
              <FormField key={key} label={text}>
                <ColorInput
                  size="small"
                  value={String(a[key])}
                  onConfirm={(color) => {
                    const hex = toHex(color);
                    if (hex) setA({ [key]: hex } as Partial<Appearance>);
                  }}
                />
              </FormField>
            ))}
          </div>
        )}
      </SettingGroup>

      <SettingGroup title={t('settings.groupLayout')}>
        <NumberField label={t('settings.radius')} value={a.borderRadius} min={0} max={24} onChange={(borderRadius) => setA({ borderRadius })} />
        <NumberField label={t('settings.spacing')} value={a.spacing} min={4} max={24} onChange={(spacing) => setA({ spacing })} />
        <SettingRow label={t('settings.slotStyle')}>
          <SegmentedToggle size="small" selected={a.slotStyle} onClick={(_: unknown, v: string) => setA({ slotStyle: v as Appearance['slotStyle'] })}>
            {SLOT_STYLES.map((s) => (
              <SegmentedToggle.Button key={s} value={s}>
                {s === 'filled' ? t('settings.slotStyleFilled') : t('settings.slotStyleOutline')}
              </SegmentedToggle.Button>
            ))}
          </SegmentedToggle>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('settings.groupLanguage')}>
        <SelectField
          label={t('settings.defaultLang')}
          value={trans.defaultLocale}
          options={TARGET_LOCALES.map((l) => ({
            id: l,
            label: `${LANGUAGES[l].nativeName} (${LANGUAGES[l].name})`,
          }))}
          onChange={handleLanguageChange}
          width="260px"
        />
        <SelectField
          label={t('settings.dateFormat')}
          value={trans.dateStyle}
          options={DATE_STYLES.map((d) => ({ id: d, label: d[0]?.toUpperCase() + d.slice(1) }))}
          onChange={(dateStyle) => update({ translations: { ...trans, dateStyle } })}
          width="260px"
        />
        <SettingRow label={t('settings.timeFormat')}>
          <SegmentedToggle size="small" selected={trans.hourCycle} onClick={(_: unknown, v: string) => update({ translations: { ...trans, hourCycle: v as (typeof HOUR_CYCLES)[number] } })}>
            {HOUR_CYCLES.map((h) => (
              <SegmentedToggle.Button key={h} value={h}>
                {h === 'h12' ? t('settings.time12') : t('settings.time24')}
              </SegmentedToggle.Button>
            ))}
          </SegmentedToggle>
        </SettingRow>
        <CopyOverrides value={value} update={update} plan={plan} />
      </SettingGroup>
    </>
  );
};

/** Merchant copy per message key for the default language. Plain text only; never HTML. */
const CopyOverrides = ({ value, update, plan }: SectionProps) => {
  const { t } = useDashboardI18n();
  const [open, setOpen] = React.useState(false);
  const trans = value.translations;
  const locale = trans.defaultLocale;
  const overrides = trans.overrides[locale] ?? {};
  const disabled = plan !== 'pro';
  const setKey = (key: string, text: string) => {
    const next = { ...overrides };
    if (text.trim()) next[key] = text;
    else delete next[key];
    const all = { ...trans.overrides };
    if (Object.keys(next).length) all[locale] = next;
    else delete all[locale];
    update({ translations: { ...trans, overrides: all } });
  };
  const edited = Object.keys(overrides).length;

  return (
    <SettingBlock label={proLabel(t('settings.customText', { locale }), plan, true)} description={t('settings.customTextInfo')}>
      <div>
        <TextButton size="small" suffixIcon={open ? <ChevronUp /> : <ChevronDown />} onClick={() => setOpen(!open)} ariaExpanded={open}>
          {open ? t('settings.hideCustomText') : t('settings.showCustomText')}
          {edited > 0 ? ` (${edited})` : ''}
        </TextButton>
      </div>
      {open && (
        <div className="ds-copy-grid">
          {MESSAGE_KEYS.map((key) => (
            <FormField key={key} label={<span className="ds-copy-key">{key}</span>}>
              <Input
                size="small"
                disabled={disabled}
                maxLength={300}
                value={overrides[key] ?? ''}
                placeholder={MESSAGES_EN[key] || '(empty by default)'}
                ariaLabel={`Custom text for ${key}`}
                onChange={(e) => setKey(key, e.target.value)}
              />
            </FormField>
          ))}
        </div>
      )}
    </SettingBlock>
  );
};
