import React from 'react';
import { Badge, Box, Button, SectionHelper, Text } from '@wix/design-system';
import { CheckmarkSmall, PremiumSmall } from '@wix/wix-ui-icons-common/lazy';
import type { Entitlement } from '../dashboard-api';
import { useDashboardI18n } from '../LanguageContext';
import { APP_ID } from '../../../../../lib/constants';

export const PlanCard = ({ entitlement }: { entitlement: Entitlement | null }) => {
  const { t, locale } = useDashboardI18n();
  if (!entitlement) return null;
  const pro = entitlement.plan === 'pro';

  const proFeatures = [
    t('plan.f1'),
    t('plan.f2'),
    t('plan.f3'),
    t('plan.f4'),
    t('plan.f5'),
    t('plan.f6'),
  ];

  return (
    <Box direction="vertical" gap="SP4">
      <Box verticalAlign="middle" align="space-between">
        <Text size="small" secondary>{t('plan.current')}</Text>
        <Badge size="small" skin={pro ? 'premium' : 'neutralLight'} prefixIcon={pro ? <PremiumSmall /> : undefined}>
          {pro ? t('plan.pro') : t('plan.basic')}
        </Badge>
      </Box>

      {!entitlement.verified && (
        <SectionHelper appearance="warning" size="small">
          {t('plan.unverified')}
        </SectionHelper>
      )}

      {entitlement.expiresAt && (
        <Text size="small" secondary>
          {t('plan.renews', { date: new Date(entitlement.expiresAt).toLocaleDateString(locale) })}
        </Text>
      )}

      {!pro && (
        <>
          <div className="ds-plan-features">
            <Text size="small" weight="bold">{t('plan.proAdds')}</Text>
            <ul>
              {proFeatures.map((f) => (
                <li key={f}>
                  <span className="ds-plan-check" aria-hidden="true">
                    <CheckmarkSmall />
                  </span>
                  <Text size="small">{f}</Text>
                </li>
              ))}
            </ul>
          </div>
          {entitlement.freeTrialAvailable && entitlement.instanceId ? (
            <Button
              as="a"
              skin="premium"
              fullWidth
              prefixIcon={<PremiumSmall />}
              href={`https://www.wix.com/apps/upgrade/${APP_ID}?appInstanceId=${encodeURIComponent(entitlement.instanceId)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('plan.startTrial')}
            </Button>
          ) : (
            <Text size="tiny" secondary>{t('plan.upgradeNote')}</Text>
          )}
        </>
      )}
    </Box>
  );
};
