import React from 'react';
import { Box, Input, SegmentedToggle, ToggleSwitch } from '@wix/design-system';
import { BASIC_MAX_DAYS_AHEAD } from '../../../../../lib/constants';
import { buildSlotWindows } from '../../../../../lib/engine/slots';
import { DEFAULT_SETTINGS } from '../../../../../lib/defaults';
import { WEEKDAYS } from '../../../../../lib/schemas';
import { minutesToHHmm } from '../../../../../lib/time/zoned';
import { NumberField, SettingGroup, SettingRow, ToggleField, proLabel, type SectionProps } from './fields';
import { useDashboardI18n } from '../LanguageContext';

/** Distinct slot IDs the current weekly hours produce, for labelling. */
function slotIds(value: SectionProps['value']) {
  const settings = { ...DEFAULT_SETTINGS, ...value };
  const seen = new Map<string, string>();
  for (const config of [value.delivery, value.pickup]) {
    for (const day of WEEKDAYS) {
      for (const w of buildSlotWindows(settings, config.workingHours[day])) {
        seen.set(w.slotId, `${minutesToHHmm(w.startMinutes)}–${minutesToHHmm(w.endMinutes)}`);
      }
    }
  }
  return [...seen.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(0, 48);
}

export const ScheduleSection = ({ value, update, plan }: SectionProps) => {
  const { t } = useDashboardI18n();
  const slots = value.slots;
  const setSlots = (patch: Partial<typeof slots>) => update({ slots: { ...slots, ...patch } });
  const isPro = plan === 'pro';
  const cutoffId = React.useId();
  const labelledSlots = slots.mode === 'timeslots' ? slotIds(value) : [];

  return (
    <>
      <SettingGroup title={t('settings.groupBookingWindow')}>
        <NumberField
          label={t('settings.minNotice')}
          info={t('settings.minNoticeDesc')}
          value={value.minNoticeMinutes / 60}
          min={0}
          max={1440}
          step={0.5}
          onChange={(h) => update({ minNoticeMinutes: Math.round(h * 60) })}
        />
        <NumberField
          label={proLabel(t('settings.maxDaysAhead'), plan, value.maxDaysAhead > BASIC_MAX_DAYS_AHEAD)}
          info={t('settings.maxDaysAheadDesc')}
          value={value.maxDaysAhead}
          min={0}
          max={isPro ? 365 : BASIC_MAX_DAYS_AHEAD}
          onChange={(maxDaysAhead) => update({ maxDaysAhead })}
        />
        <ToggleField
          label={t('settings.sameDay')}
          info={t('settings.sameDayDesc')}
          checked={value.sameDayEnabled}
          onChange={(sameDayEnabled) => update({ sameDayEnabled })}
        />
        <SettingRow label={t('settings.cutoff')} description={t('settings.cutoffInfo')} htmlFor={cutoffId}>
          <Box gap="SP3" verticalAlign="middle">
            <ToggleSwitch
              id={cutoffId}
              checked={value.cutoff.enabled}
              onChange={(e) => update({ cutoff: { ...value.cutoff, enabled: e.target.checked } })}
            />
            {value.cutoff.enabled && (
              <Box width="100px">
                <Input
                  size="small"
                  value={value.cutoff.time}
                  placeholder="17:00"
                  ariaLabel={t('settings.cutoffTime')}
                  onChange={(e) => update({ cutoff: { ...value.cutoff, time: e.target.value } })}
                />
              </Box>
            )}
          </Box>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('settings.groupTimeSlots')}>
        <SettingRow label={t('settings.customerChooses')} description={t('settings.customerChoosesDesc')}>
          <SegmentedToggle
            size="small"
            selected={slots.mode}
            onClick={(_: unknown, v: string) => setSlots({ mode: v as typeof slots.mode })}
          >
            <SegmentedToggle.Button value="timeslots">{t('settings.modeSlots')}</SegmentedToggle.Button>
            <SegmentedToggle.Button value="dateOnly">{t('settings.modeDateOnly')}</SegmentedToggle.Button>
          </SegmentedToggle>
        </SettingRow>
        {slots.mode === 'timeslots' && (
          <>
            <NumberField
              label={t('settings.slotInterval')}
              value={slots.durationMinutes}
              min={15}
              max={720}
              step={15}
              onChange={(durationMinutes) => setSlots({ durationMinutes, intervalMinutes: Math.max(slots.intervalMinutes, durationMinutes) })}
            />
            <NumberField
              label={t('settings.slotStartEvery')}
              info={t('settings.slotIntervalInfo')}
              value={slots.intervalMinutes}
              min={slots.durationMinutes}
              max={720}
              step={15}
              onChange={(intervalMinutes) => setSlots({ intervalMinutes })}
            />
            <NumberField
              label={t('settings.slotBuffer')}
              info={t('settings.slotBufferDesc')}
              value={slots.bufferMinutes}
              min={0}
              max={240}
              step={5}
              onChange={(bufferMinutes) => setSlots({ bufferMinutes })}
            />
          </>
        )}
        <NumberField
          label={proLabel(t('settings.slotCapacity'), plan, true)}
          info={t('settings.slotCapacityDesc')}
          value={slots.defaultCapacity}
          min={0}
          max={100000}
          disabled={!isPro}
          onChange={(defaultCapacity) => setSlots({ defaultCapacity })}
        />
        {labelledSlots.length > 0 && (
          <SettingRow label={proLabel(t('settings.customSlotLabels'), plan, true)} description={t('settings.customSlotLabelsInfo')} wide>
            <div className="ds-slot-labels">
                {labelledSlots.map(([id, time]) => (
                  <React.Fragment key={id}>
                    <span className="ds-time-chip">{time}</span>
                    <Input
                      size="small"
                      disabled={!isPro}
                      value={slots.labels[id] ?? ''}
                      placeholder={time}
                      maxLength={60}
                      ariaLabel={`${t('settings.customSlotLabels')} ${time}`}
                      onChange={(e) => {
                        const labels = { ...slots.labels };
                        if (e.target.value) labels[id] = e.target.value;
                        else delete labels[id];
                        setSlots({ labels });
                      }}
                    />
                  </React.Fragment>
                ))}
            </div>
          </SettingRow>
        )}
      </SettingGroup>
    </>
  );
};
