import React, { useEffect } from 'react';
import { Box, Button, Card, SkeletonGroup, SkeletonLine, SkeletonRectangle, SectionHelper } from '@wix/design-system';
import { Block, DateAndTime, Delivery, Notification, Package, Paintbrush, RevertReset, Settings as SettingsIcon } from '@wix/wix-ui-icons-common/lazy';
import { SettingsPage, useSettingsPage, useSettingsPageContext } from '@wix/patterns';
import { useController, useForm } from '@wix/patterns/form';
import { DEFAULT_SETTINGS_INPUT } from '../../../../../lib/defaults';
import { settingsInputSchema, type Settings, type SettingsInput } from '../../../../../lib/schemas';
import { api, type Entitlement } from '../dashboard-api';
import { AppearanceSection } from './AppearanceSection';
import { ClosuresSection } from './ClosuresSection';
import { GeneralSection } from './GeneralSection';
import { MethodSection, MethodToggle } from './MethodSection';
import { SettingsCard } from './fields';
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

type SectionDef = {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  suffix?: React.ReactNode;
  body: React.ReactNode;
};

const SettingsSections = ({ initialData }: { initialData: Loaded }) => {
  const { page, field } = useSettingsField(initialData);
  const { t } = useDashboardI18n();
  const value = field.value;
  const plan = (page.settings ?? initialData).entitlement.plan;
  const update = (patch: Partial<SettingsInput>) => field.onChange({ ...value, ...patch });
  const props = { value, update, plan };

  const sections: SectionDef[] = [
    { id: 'settings-general', icon: <SettingsIcon />, title: t('settings.general'), description: t('settings.generalDesc'), body: <GeneralSection {...props} /> },
    { id: 'settings-schedule', icon: <DateAndTime />, title: t('settings.schedule'), description: t('settings.scheduleDesc'), body: <ScheduleSection {...props} /> },
    {
      id: 'settings-delivery',
      icon: <Delivery />,
      title: t('settings.delivery'),
      description: t('settings.deliveryDesc'),
      suffix: <MethodToggle {...props} method="delivery" />,
      body: <MethodSection {...props} method="delivery" />,
    },
    {
      id: 'settings-pickup',
      icon: <Package />,
      title: t('settings.pickup'),
      description: t('settings.pickupDesc'),
      suffix: <MethodToggle {...props} method="pickup" />,
      body: <MethodSection {...props} method="pickup" />,
    },
    { id: 'settings-closures', icon: <Block />, title: t('settings.closures'), description: t('settings.closuresDesc'), body: <ClosuresSection {...props} /> },
    { id: 'settings-notifications', icon: <Notification />, title: t('settings.notifications'), description: t('settings.notificationsDesc'), body: <NotificationsSection {...props} /> },
    { id: 'settings-appearance', icon: <Paintbrush />, title: t('settings.appearance'), description: t('settings.appearanceDesc'), body: <AppearanceSection {...props} /> },
  ];

  return (
    <div className="ds-settings">
      <SectionNav sections={sections} />
      {sections.map((section) => (
        <SettingsCard
          key={section.id}
          id={section.id}
          icon={section.icon}
          title={section.title}
          description={section.description}
          suffix={section.suffix}
        >
          {section.body}
        </SettingsCard>
      ))}
      <SettingsCard
        id="settings-reset"
        icon={<RevertReset />}
        title={t('settings.reset')}
        description={t('settings.resetDesc')}
        suffix={
          <Button
            size="small"
            priority="secondary"
            skin="destructive"
            onClick={() => field.onChange({ ...DEFAULT_SETTINGS_INPUT, timezone: value.timezone })}
          >
            {t('settings.resetButton')}
          </Button>
        }
      />
    </div>
  );
};

/** Pill links that scroll to each card and highlight the one in view. */
const SectionNav = ({ sections }: { sections: Array<Pick<SectionDef, 'id' | 'title'>> }) => {
  const { t } = useDashboardI18n();
  const [active, setActive] = React.useState(sections[0]?.id);
  const ids = sections.map((s) => s.id).join('|');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.boundingClientRect.top);
          else visible.delete(entry.target.id);
        }
        const first = [...visible.entries()].sort((a, b) => a[1] - b[1])[0];
        if (first) setActive(first[0]);
      },
      { rootMargin: '0px 0px -60% 0px' },
    );
    for (const id of ids.split('|')) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);

  return (
    <nav className="ds-section-nav" aria-label={t('settings.jumpTo')}>
      {sections.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          className={`ds-section-nav__link${active === s.id ? ' is-active' : ''}`}
          aria-current={active === s.id ? 'true' : undefined}
          onClick={(e) => {
            e.preventDefault();
            setActive(s.id);
            document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        >
          {s.title}
        </a>
      ))}
    </nav>
  );
};

const PreviewAndPlan = ({ initialData }: { initialData: Loaded }) => {
  const { page, field } = useSettingsField(initialData);
  const { t } = useDashboardI18n();
  return (
    <div className="ds-settings-aside">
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
    </div>
  );
};
