import React from 'react';
import { Box, Dropdown } from '@wix/design-system';
import { REQUIRED_MODES } from '../../../../../lib/schemas';
import { NumberField, SelectField, SettingGroup, SettingRow, ToggleField, proLabel, type SectionProps } from './fields';
import { useDashboardI18n } from '../LanguageContext';
import { StartFreeTrialButton } from '../StartFreeTrialButton';

function timeZones(): string[] {
  try {
    return Intl.supportedValuesOf('timeZone');
  } catch {
    return ['UTC'];
  }
}

export const GeneralSection = ({
  value, update, plan, freeTrialInstanceId,
}: SectionProps & { freeTrialInstanceId: string | null }) => {
  const { t } = useDashboardI18n();
  const zones = React.useMemo(timeZones, []);
  const isPro = plan === 'pro';

  const requiredLabels = {
    all: t('settings.reqAll'),
    selectedProducts: t('settings.reqSelected'),
    optional: t('settings.reqOptional'),
  };

  return (
    <SettingGroup>
      <ToggleField
        label={proLabel(t('settings.enabled'), plan, true)}
        checked={isPro && value.enabled}
        onChange={(enabled) => update({ enabled })}
        disabled={!isPro}
        info={t('settings.enabledInfo')}
        action={!isPro && freeTrialInstanceId ? <StartFreeTrialButton instanceId={freeTrialInstanceId} /> : undefined}
      />
      <SelectField
        label={proLabel(t('settings.requirement'), plan, value.requiredMode === 'selectedProducts')}
        info={t('settings.requirementDesc')}
        value={value.requiredMode}
        options={REQUIRED_MODES.map((m) => ({ id: m, label: requiredLabels[m] }))}
        onChange={(requiredMode) => update({ requiredMode })}
        width="360px"
      />
      <SettingRow label={t('settings.timezone')} description={t('settings.timezoneInfo')}>
        <Box width="360px" maxWidth="100%">
          <Dropdown
            selectedId={value.timezone}
            options={zones.map((z) => ({ id: z, value: z.replace(/_/g, ' ') }))}
            onSelect={(o) => update({ timezone: String(o.id) })}
            popoverProps={{ appendTo: 'window' }}
          />
        </Box>
      </SettingRow>
      <NumberField
        label={t('settings.holdMinutes')}
        value={value.holdMinutes}
        min={5}
        max={120}
        onChange={(holdMinutes) => update({ holdMinutes })}
        info={t('settings.holdMinutesInfo')}
      />
    </SettingGroup>
  );
};
