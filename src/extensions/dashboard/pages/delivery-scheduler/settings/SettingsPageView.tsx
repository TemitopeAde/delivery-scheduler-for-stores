import React, { useEffect } from 'react';
import { Accordion, Box, Button, Card, SkeletonGroup, SkeletonLine, SkeletonRectangle, SectionHelper } from '@wix/design-system';
import { SettingsPage, useSettingsPage, useSettingsPageContext } from '@wix/patterns';
import { useController, useForm } from '@wix/patterns/form';
import { DEFAULT_SETTINGS_INPUT } from '../../../../../lib/defaults';
import { settingsInputSchema, type Settings, type SettingsInput } from '../../../../../lib/schemas';
import { api, type Entitlement } from '../dashboard-api';
import { SectionTabs } from '../SectionTabs';
import { AppearanceSection } from './AppearanceSection';
import { ClosuresSection } from './ClosuresSection';
import { GeneralSection } from './GeneralSection';
import { MethodSection } from './MethodSection';
import { NotificationsSection } from './NotificationsSection';
import { PlanCard } from './PlanCard';
import { ScheduleSection } from './ScheduleSection';
import { WidgetPreview } from './WidgetPreview';
import { useDashboardI18n } from '../LanguageContext';

type Loaded = { settings: Settings; entitlement: Entitlement };
type SettingsForm = { settings: SettingsInput };

function toInput(settings: Settings): SettingsInput {
  const { schemaVersion: _v, settingsRevision: _r, configured, updatedAt: _u, ...input } = settings;
  if (!configured && input.timezone === 'UTC') {
    return { ...input, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' };
  }
  return input;
}

class SettingsValidationError extends Error {}

export const SettingsPageView = () => {
  const { t } = useDashboardI18n();
  const [data, setData] = React.useState<Loaded | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const mountedRef = React.useRef(true);
  const requestIdRef = React.useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = React.useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setError(null);
    try {
      const result = await api.getSettings();
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setData(result);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      console.error('Settings failed', err);
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <Box padding="SP6">
        <SectionHelper skin="danger" title={t('settings.title')} actionText={t('common.retry')} onAction={() => void load()}>
          {error}
        </SectionHelper>
      </Box>
    );
  }

  if (!data) {
    return (
      <div className="settings-loading" role="status" aria-label={t('settings.title')} aria-busy="true">
        <SkeletonGroup skin="light">
          <div aria-hidden="true">
            <div className="settings-loading-heading">
              <SkeletonRectangle width="180px" height="28px" />
              <SkeletonLine width="60%" />
            </div>
            <div className="settings-loading-columns">
              <div className="settings-loading-main">
                <SkeletonRectangle height="40px" />
                <div className="settings-loading-card">
                  <SkeletonLine width="35%" />
                  <SkeletonLine width="70%" />
                  <SkeletonRectangle height="44px" />
                  <SkeletonLine width="40%" />
                  <SkeletonRectangle height="44px" />
                </div>
                <SkeletonRectangle height="64px" />
                <SkeletonRectangle height="64px" />
                <SkeletonRectangle height="64px" />
              </div>
              <div className="settings-loading-side">
                <div className="settings-loading-card">
                  <SkeletonLine width="55%" />
                  <SkeletonRectangle height="230px" />
                </div>
                <div className="settings-loading-card">
                  <SkeletonLine width="45%" />
                  <SkeletonLine width="80%" />
                  <SkeletonRectangle height="40px" />
                </div>
              </div>
            </div>
          </div>
        </SkeletonGroup>
      </div>
    );
  }

  return <SettingsPageLoaded initialData={data} />;
};

const SettingsPageLoaded = ({ initialData }: { initialData: Loaded }) => {
  const form = useForm<SettingsForm>({ defaultValues: { settings: toInput(initialData.settings) } });
  const loaded = React.useRef<Loaded>(initialData);
  const usedInitial = React.useRef(false);
  const { t, setLocale } = useDashboardI18n();

  useEffect(() => {
    const handleLocaleChange = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      const newLocale = customEvent.detail;
      if (newLocale) {
        const current = form.getValues().settings;
        if (current && current.translations.defaultLocale !== newLocale) {
          form.setValue('settings.translations.defaultLocale', newLocale);
        }
      }
    };
    window.addEventListener('ds-locale-changed', handleLocaleChange);
    return () => window.removeEventListener('ds-locale-changed', handleLocaleChange);
  }, [form]);

  const state = useSettingsPage<Loaded, SettingsForm>({
    form,
    fetch: async () => {
      const result = usedInitial.current ? await api.getSettings() : initialData;
      usedInitial.current = true;
      loaded.current = result;
      form.reset({ settings: toInput(result.settings) });
      return { settings: result };
    },
    onSave: async () => {
      const parsed = settingsInputSchema.safeParse(form.getValues().settings);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        throw new SettingsValidationError(
          issue ? `${issue.path.join(' › ') || 'Settings'}: ${issue.message}` : t('settings.saveError'),
        );
      }
      const revision = loaded.current.settings.settingsRevision ?? 0;
      const result = await api.saveSettings(revision, parsed.data);
      loaded.current = result;
      form.reset({ settings: toInput(result.settings) });
      if (result.settings.translations.defaultLocale) {
        void setLocale(result.settings.translations.defaultLocale as any);
      }
    },
    onCancel: async () => {
      form.reset({ settings: toInput(loaded.current.settings) });
    },
    saveSuccessToast: t('settings.saveSuccess'),
    saveErrorToast: (err, { retry }) => ({
      message: err instanceof Error ? err.message : t('settings.saveError'),
      ...(err instanceof SettingsValidationError ? {} : { action: { text: t('common.retry'), onClick: retry } }),
    }),
  });

  return (
    <SettingsPage state={state}>
      <SettingsPage.Header title={{ text: t('settings.title') }} subtitle={{ text: t('settings.subtitle') }} />
      <SettingsPage.Content>
        <SettingsPage.MainContent>
          <SectionTabs />
          <SettingsSections initialData={initialData} />
        </SettingsPage.MainContent>
        <SettingsPage.AdditionalContent>
          <PreviewAndPlan initialData={initialData} />
        </SettingsPage.AdditionalContent>
      </SettingsPage.Content>
    </SettingsPage>
  );
};

const useSettingsField = (initialData: Loaded) => {
  const page = useSettingsPageContext<Loaded, SettingsForm>();
  const { field } = useController({
    name: 'settings',
    control: page.form.control,
    defaultValue: toInput((page.settings ?? initialData).settings),
  });
  return { page, field };
};

const SettingsSections = ({ initialData }: { initialData: Loaded }) => {
  const { page, field } = useSettingsField(initialData);
  const { t } = useDashboardI18n();
  const value = field.value;
  const plan = (page.settings ?? initialData).entitlement.plan;
  const update = (patch: Partial<SettingsInput>) => field.onChange({ ...value, ...patch });
  const props = { value, update, plan };

  return (
    <Card>
      <Accordion
        multiple
        items={[
          { title: t('settings.general'), initiallyOpen: true, children: <GeneralSection {...props} /> },
          { title: t('settings.schedule'), children: <ScheduleSection {...props} /> },
          { title: t('settings.closures'), children: <ClosuresSection {...props} /> },
          { title: t('settings.delivery'), children: <MethodSection {...props} method="delivery" /> },
          { title: t('settings.pickup'), children: <MethodSection {...props} method="pickup" /> },
          { title: t('settings.notifications'), children: <NotificationsSection {...props} /> },
          { title: t('settings.appearance'), children: <AppearanceSection {...props} /> },
          {
            title: t('settings.reset'),
            subtitle: t('settings.resetSubtitle'),
            children: (
              <Button priority="secondary" onClick={() => field.onChange({ ...DEFAULT_SETTINGS_INPUT, timezone: value.timezone })}>
                {t('settings.resetButton')}
              </Button>
            ),
          },
        ]}
      />
    </Card>
  );
};

const PreviewAndPlan = ({ initialData }: { initialData: Loaded }) => {
  const { page, field } = useSettingsField(initialData);
  const { t } = useDashboardI18n();
  return (
    <Box direction="vertical" gap="SP4">
      <Card>
        <Card.Header title={t('settings.previewTitle')} />
        <Card.Divider />
        <Card.Content>
          <WidgetPreview value={field.value} />
        </Card.Content>
      </Card>
      <Card>
        <Card.Header title={t('settings.planTitle')} />
        <Card.Divider />
        <Card.Content>
          <PlanCard entitlement={(page.settings ?? initialData).entitlement} />
        </Card.Content>
      </Card>
    </Box>
  );
};
