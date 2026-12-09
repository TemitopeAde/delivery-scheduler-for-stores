import React from 'react';
import { SettingGroup, ToggleField, type SectionProps } from './fields';
import { useDashboardI18n } from '../LanguageContext';

export const NotificationsSection = ({ value, update }: SectionProps) => {
  const { t } = useDashboardI18n();
  const n = value.notificationSettings;
  const set = (patch: Partial<typeof n>) => update({ notificationSettings: { ...n, ...patch } });

  return (
    <SettingGroup>
      <ToggleField
        label={t('settings.notifMerchantNewOrder')}
        info={t('settings.notifMerchantNewOrderDesc')}
        checked={n.merchantNewOrder}
        onChange={(merchantNewOrder) => set({ merchantNewOrder })}
      />
      <ToggleField
        label={t('settings.notifScheduleChanged')}
        info={t('settings.notifScheduleChangedDesc')}
        checked={n.scheduleChanged}
        onChange={(scheduleChanged) => set({ scheduleChanged })}
      />
      <ToggleField
        label={t('settings.notifNeedsReview')}
        info={t('settings.notifNeedsReviewDesc')}
        checked={n.needsReview}
        onChange={(needsReview) => set({ needsReview })}
      />
    </SettingGroup>
  );
};
