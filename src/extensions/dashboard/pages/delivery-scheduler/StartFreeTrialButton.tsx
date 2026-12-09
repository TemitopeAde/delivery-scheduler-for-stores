import React from 'react';
import { Button } from '@wix/design-system';
import { PremiumSmall } from '@wix/wix-ui-icons-common/lazy';
import { APP_ID } from '../../../../lib/constants';
import { useDashboardI18n } from './LanguageContext';

export function StartFreeTrialButton({ instanceId, fullWidth }: { instanceId: string; fullWidth?: boolean }) {
  const { t } = useDashboardI18n();

  return (
    <Button
      as="a"
      skin="premium"
      fullWidth={fullWidth}
      prefixIcon={<PremiumSmall />}
      href={`https://www.wix.com/apps/upgrade/${APP_ID}?appInstanceId=${encodeURIComponent(instanceId)}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      {t('plan.startTrial')}
    </Button>
  );
}
