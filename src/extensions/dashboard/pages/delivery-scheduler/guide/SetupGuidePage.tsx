import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Card, Page, Text } from '@wix/design-system';
import { PageWrapper } from '@wix/patterns';
import { SectionTabs } from '../SectionTabs';

export const SetupGuidePage = () => {
  const navigate = useNavigate();

  return (
    <PageWrapper>
      <Page>
        <Page.Header
          title="Setup guide"
          subtitle="Set up delivery or pickup scheduling for your store checkout."
        />
        <Page.Content>
          <Box direction="vertical" gap="SP4">
            <SectionTabs />
            <Card>
              <Card.Header title="Set up the scheduler" subtitle="Complete these steps in order, then run a checkout test." />
              <Card.Divider />
              <Card.Content>
                <Box direction="vertical" gap="SP4">
                  <GuideStep number="1" title="Add it to checkout">
                    From Overview, choose <strong>Add to checkout</strong>. This places the Delivery Scheduler in the checkout delivery step. If it is already placed, continue to Settings.
                  </GuideStep>
                  <GuideStep number="2" title="Set store hours and timezone">
                    In Settings, choose the timezone used for your store operations. Add the days and hours when delivery or pickup is available, plus any preparation time and advance booking limits.
                  </GuideStep>
                  <GuideStep number="3" title="Choose fulfilment methods">
                    Enable Delivery, Pickup, or both. For pickup, enter the pickup location. Set method-specific hours and customer instructions where needed.
                  </GuideStep>
                  <GuideStep number="4" title="Set the scheduling rules">
                    Choose whether scheduling is required for all orders, selected products, or optional. Configure slot length, capacity, closed dates, and special hours to match your operation.
                  </GuideStep>
                  <GuideStep number="5" title="Enable and save">
                    Turn on <strong>Scheduling enabled</strong>, then save Settings. When scheduling is off, the checkout button is hidden and checkout is not blocked.
                  </GuideStep>
                  <GuideStep number="6" title="Publish Wix order fields">
                    To store delivery schedule details on Wix orders, add a Schema Plugin for the eCommerce Order object in the Wix app dashboard. Use the order schema supplied with the app, then publish a new app version.
                  </GuideStep>
                  <GuideStep number="7" title="Test the full flow">
                    Open checkout with a store product, choose an available date and time, and complete a test order. Check the schedule in Delivery Scheduler → Orders. When the order schema is published, also confirm the scheduler fields on the Wix order.
                  </GuideStep>
                  <Box gap="SP2">
                    <Button onClick={() => navigate('/settings')}>Open settings</Button>
                    <Button priority="secondary" onClick={() => navigate('/')}>Open overview</Button>
                  </Box>
                </Box>
              </Card.Content>
            </Card>

            <Text size="small" secondary>
              Existing orders that were processed before the order schema was published may need a one-time resync before their Wix order fields appear.
            </Text>
          </Box>
        </Page.Content>
      </Page>
    </PageWrapper>
  );
};

const GuideStep = ({ number, title, children }: { number: string; title: string; children: React.ReactNode }) => (
  <Box direction="vertical" gap="SP1">
    <Text weight="bold">{number}. {title}</Text>
    <Text size="small">{children}</Text>
  </Box>
);
