import React from 'react';
import { Box, DatePicker, IconButton, Tag, Text, TextButton } from '@wix/design-system';
import { Add, Delete } from '@wix/wix-ui-icons-common/lazy';
import type { TimeInterval } from '../../../../../lib/schemas';
import { displayDate, pickedDateToLocal } from '../labels';
import { useDashboardI18n } from '../LanguageContext';
import { IntervalInputs } from './WeekHoursEditor';

const toPicker = (localDate: string) => {
  const [y = 1970, m = 1, d = 1] = localDate.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** A sorted list of blocked dates, shown as removable chips. */
export const DateListEditor = ({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) => {
  const { t, locale } = useDashboardI18n();
  return (
    <Box direction="vertical" gap="SP3">
      {value.length > 0 && (
        <div className="ds-chips">
          {value.map((date) => (
            <Tag key={date} id={date} size="small" theme="standard" removable onRemove={() => onChange(value.filter((d) => d !== date))}>
              {displayDate(date, locale)}
            </Tag>
          ))}
        </div>
      )}
      <Box width="220px">
        <DatePicker
          width="100%"
          size="small"
          placeholderText={t('settings.addDate')}
          onChange={(date) => {
            const local = pickedDateToLocal(date);
            if (local && !value.includes(local)) onChange([...value, local].sort());
          }}
        />
      </Box>
    </Box>
  );
};

export interface DateOverride {
  date: string;
  intervals: TimeInterval[];
}

/** Date-specific opening hours; no intervals means closed that day. */
export const DateOverridesEditor = ({
  value,
  onChange,
}: {
  value: DateOverride[];
  onChange: (v: DateOverride[]) => void;
}) => {
  const { t } = useDashboardI18n();
  const set = (index: number, next: DateOverride) => onChange(value.map((o, i) => (i === index ? next : o)));
  return (
    <Box direction="vertical" gap="SP3">
      {value.length > 0 && (
        <div className="ds-list">
          {value.map((override, index) => (
            <div key={`${override.date}-${index}`} className="ds-list__item ds-list__item--top">
              <Box width="170px" flexShrink={0}>
                <DatePicker
                  width="100%"
                  size="small"
                  value={toPicker(override.date)}
                  onChange={(d) => set(index, { ...override, date: pickedDateToLocal(d) ?? override.date })}
                />
              </Box>
              <div className="ds-week__intervals">
                {override.intervals.length === 0 && (
                  <Text size="small" secondary>
                    {t('settings.closed')}
                  </Text>
                )}
                {override.intervals.map((interval, i) => (
                  <IntervalInputs
                    key={i}
                    interval={interval}
                    label={`${override.date} ${i + 1}`}
                    onChange={(next) => set(index, { ...override, intervals: override.intervals.map((x, j) => (j === i ? next : x)) })}
                    onRemove={() => set(index, { ...override, intervals: override.intervals.filter((_, j) => j !== i) })}
                  />
                ))}
                <TextButton
                  size="small"
                  prefixIcon={<Add />}
                  onClick={() => set(index, { ...override, intervals: [...override.intervals, { start: '09:00', end: '17:00' }] })}
                >
                  {t('settings.addHours')}
                </TextButton>
              </div>
              <div className="ds-list__actions">
                <IconButton size="small" priority="secondary" ariaLabel={t('settings.remove')} onClick={() => onChange(value.filter((_, i) => i !== index))}>
                  <Delete />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      )}
      <div>
        <TextButton
          size="small"
          prefixIcon={<Add />}
          onClick={() => onChange([...value, { date: pickedDateToLocal(new Date()) ?? '2026-01-01', intervals: [] }])}
        >
          {t('settings.addSpecialHours')}
        </TextButton>
      </div>
    </Box>
  );
};
