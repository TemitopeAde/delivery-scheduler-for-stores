import React from 'react';
import { IconButton, Input, Text, TextButton, ToggleSwitch } from '@wix/design-system';
import { Add, DateDuplicate, Delete } from '@wix/wix-ui-icons-common/lazy';
import { WEEKDAYS, type TimeInterval, type WeekHours, type Weekday } from '../../../../../lib/schemas';
import { useDashboardI18n } from '../LanguageContext';
import type { DashboardMessageKey } from '../../../../../lib/i18n/dashboard-messages';

const DAY_KEY_MAP: Record<Weekday, DashboardMessageKey> = {
  mon: 'common.monday',
  tue: 'common.tuesday',
  wed: 'common.wednesday',
  thu: 'common.thursday',
  fri: 'common.friday',
  sat: 'common.saturday',
  sun: 'common.sunday',
};

const DEFAULT_INTERVAL: TimeInterval = { start: '09:00', end: '17:00' };

/** A start–end pair of HH:mm inputs with a remove button. */
export const IntervalInputs = ({
  interval,
  label,
  onChange,
  onRemove,
}: {
  interval: TimeInterval;
  label: string;
  onChange: (next: TimeInterval) => void;
  onRemove: () => void;
}) => {
  const { t } = useDashboardI18n();
  return (
    <div className="ds-interval">
      <Input size="small" value={interval.start} placeholder="09:00" ariaLabel={`${label} start`} onChange={(e) => onChange({ ...interval, start: e.target.value })} />
      <span className="ds-interval__dash" aria-hidden="true">–</span>
      <Input size="small" value={interval.end} placeholder="17:00" ariaLabel={`${label} end`} onChange={(e) => onChange({ ...interval, end: e.target.value })} />
      <IconButton size="tiny" skin="inverted" ariaLabel={`${t('settings.remove')} ${label}`} onClick={onRemove}>
        <Delete />
      </IconButton>
    </div>
  );
};

/** Opening hours per weekday as HH:mm ranges; the server validates every range with Zod. */
export const WeekHoursEditor = ({
  value,
  onChange,
}: {
  value: WeekHours;
  onChange: (next: WeekHours) => void;
}) => {
  const { t } = useDashboardI18n();
  const idPrefix = React.useId();
  const setDay = (day: Weekday, intervals: TimeInterval[]) => onChange({ ...value, [day]: intervals });
  const copyMonday = () => {
    const monday = value.mon;
    onChange(Object.fromEntries(WEEKDAYS.map((d) => [d, monday.map((i) => ({ ...i }))])) as WeekHours);
  };

  return (
    <div className="ds-week">
      {WEEKDAYS.map((day) => {
        const intervals = value[day];
        const open = intervals.length > 0;
        const dayLabel = t(DAY_KEY_MAP[day]);
        const switchId = `${idPrefix}-${day}`;
        return (
          <div key={day} className={`ds-week__row${open ? '' : ' is-closed'}`}>
            <label className="ds-week__day" htmlFor={switchId}>
              {dayLabel}
            </label>
            <div className="ds-week__toggle">
              <ToggleSwitch
                id={switchId}
                size="small"
                checked={open}
                onChange={(e) => setDay(day, e.target.checked ? [{ ...DEFAULT_INTERVAL }] : [])}
              />
              <Text size="small" secondary={!open}>
                {open ? t('settings.open') : t('settings.closed')}
              </Text>
            </div>
            <div className="ds-week__intervals">
              {intervals.map((interval, index) => (
                <IntervalInputs
                  key={index}
                  interval={interval}
                  label={`${dayLabel} ${index + 1}`}
                  onChange={(next) => setDay(day, intervals.map((x, i) => (i === index ? next : x)))}
                  onRemove={() => setDay(day, intervals.filter((_, i) => i !== index))}
                />
              ))}
              {open && (
                <TextButton
                  size="small"
                  prefixIcon={<Add />}
                  onClick={() => setDay(day, [...intervals, { ...DEFAULT_INTERVAL }])}
                >
                  {t('settings.addHours')}
                </TextButton>
              )}
            </div>
          </div>
        );
      })}
      <div className="ds-week__footer">
        <TextButton size="small" prefixIcon={<DateDuplicate />} onClick={copyMonday}>
          {t('settings.applyToAll')}
        </TextButton>
      </div>
    </div>
  );
};
