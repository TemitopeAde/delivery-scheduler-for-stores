import React from 'react';
import { Box, Text, ToggleSwitch, Tooltip } from '@wix/design-system';
import type { SettingsInput } from '../../../../../lib/schemas';
import { DateListEditor, DateOverridesEditor } from './DateListEditor';
import { MutedNote, NumberField, ProBadge, SettingBlock, SettingGroup, TextField, proLabel, type SectionProps } from './fields';
import { WeekHoursEditor } from './WeekHoursEditor';
import { useDashboardI18n } from '../LanguageContext';
import { StartFreeTrialButton } from '../StartFreeTrialButton';

export type MethodKey = 'delivery' | 'pickup';

const useMethod = ({ value, update, method }: Pick<SectionProps, 'value' | 'update'> & { method: MethodKey }) => {
  const config = value[method];
  const set = (patch: Partial<SettingsInput[MethodKey]>) =>
    method === 'delivery'
      ? update({ delivery: { ...value.delivery, ...patch } })
      : update({ pickup: { ...value.pickup, ...patch } });
  const otherEnabled = method === 'delivery' ? value.pickup.enabled : value.delivery.enabled;
  return { config, set, otherEnabled };
};

/** The on/off switch shown in the method card's header. */
export const MethodToggle = ({ value, update, plan, method }: SectionProps & { method: MethodKey }) => {
  const { t } = useDashboardI18n();
  const { config, set, otherEnabled } = useMethod({ value, update, method });
  const id = React.useId();
  const label = method === 'delivery' ? t('settings.offerDelivery') : t('settings.offerPickup');
  const needsPro = plan !== 'pro' && otherEnabled;

  const control = (
    <Box gap="SP2" verticalAlign="middle">
      {needsPro && <ProBadge />}
      <label htmlFor={id} className="ds-method-toggle__label">
        <Text size="small" weight="bold" secondary={!config.enabled}>
          {config.enabled ? t('settings.methodOn') : t('settings.methodOff')}
        </Text>
      </label>
      <ToggleSwitch id={id} aria-label={label} checked={config.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
    </Box>
  );

  return plan === 'pro' ? (
    control
  ) : (
    <Tooltip content={t('settings.bothMethodsInfo')} placement="top">
      {control}
    </Tooltip>
  );
};

export const MethodSection = ({
  value, update, plan, method, freeTrialInstanceId,
}: SectionProps & { method: MethodKey; freeTrialInstanceId: string | null }) => {
  const { t } = useDashboardI18n();
  const { config, set, otherEnabled } = useMethod({ value, update, method });
  const methodName = method === 'delivery' ? t('common.delivery') : t('common.pickup');
  const trialAction = plan !== 'pro' && otherEnabled && freeTrialInstanceId ? (
    <Box paddingTop="SP3" paddingBottom="SP2" align="right">
      <StartFreeTrialButton instanceId={freeTrialInstanceId} />
    </Box>
  ) : null;

  if (!config.enabled) {
    return (
      <>
        {trialAction}
        <MutedNote>{t('settings.methodOffNote', { method: methodName })}</MutedNote>
      </>
    );
  }

  return (
    <>
      {trialAction}
      {method === 'pickup' && (
        <SettingGroup title={t('settings.groupLocation')}>
          <div className="ds-form-grid">
            <TextField label={t('settings.pickupLocationName')} value={value.pickup.locationName} maxLength={120} onChange={(locationName) => set({ locationName })} />
            <TextField label={t('settings.pickupAddress')} value={value.pickup.locationAddress} maxLength={300} onChange={(locationAddress) => set({ locationAddress })} />
            <div className="ds-form-grid__full">
              <TextField
                label={t('settings.pickupInstructions')}
                multiline
                value={value.pickup.instructions}
                maxLength={500}
                onChange={(instructions) => set({ instructions })}
              />
            </div>
          </div>
        </SettingGroup>
      )}
      {method === 'delivery' && (
        <SettingGroup>
          <TextField label={t('settings.deliveryNote')} multiline value={value.delivery.note} maxLength={500} onChange={(note) => set({ note })} />
        </SettingGroup>
      )}

      <SettingGroup title={t('settings.groupAvailability')}>
        <SettingBlock label={t('settings.weeklyHours')} description={t('settings.weeklyHoursDesc')}>
          <WeekHoursEditor value={config.workingHours} onChange={(workingHours) => set({ workingHours })} />
        </SettingBlock>
        <SettingBlock label={t('settings.specialHours')} description={t('settings.specialHoursDesc')}>
          <DateOverridesEditor value={config.dateOverrides} onChange={(dateOverrides) => set({ dateOverrides })} />
        </SettingBlock>
        <SettingBlock label={t('settings.blockedDatesMethod', { method: methodName })} description={t('settings.blockedDatesDesc')}>
          <DateListEditor value={config.blockedDates} onChange={(blockedDates) => set({ blockedDates })} />
        </SettingBlock>
      </SettingGroup>

      <SettingGroup title={t('settings.groupLimits')}>
        <NumberField
          label={proLabel(t('settings.dailyCapacity'), plan, true)}
          info={t('settings.dailyCapacityDesc')}
          value={config.dailyCapacity}
          min={0}
          max={100000}
          disabled={plan !== 'pro'}
          onChange={(dailyCapacity) => set({ dailyCapacity })}
        />
      </SettingGroup>
    </>
  );
};
