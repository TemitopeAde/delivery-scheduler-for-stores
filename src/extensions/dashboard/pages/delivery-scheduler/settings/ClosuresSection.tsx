import React from 'react';
import { Box, DatePicker, IconButton, Input, Text, TextButton } from '@wix/design-system';
import { Add, Delete } from '@wix/wix-ui-icons-common/lazy';
import { displayDate, pickedDateToLocal } from '../labels';
import { DateListEditor } from './DateListEditor';
import { SettingBlock, SettingGroup, type SectionProps } from './fields';
import { useDashboardI18n } from '../LanguageContext';

const toPicker = (localDate: string) => {
  const [y = 1970, m = 1, d = 1] = localDate.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const ClosuresSection = ({ value, update }: SectionProps) => {
  const { t, locale } = useDashboardI18n();
  const today = pickedDateToLocal(new Date()) ?? '2026-01-01';

  return (
    <SettingGroup>
      <SettingBlock label={t('settings.blockedDates')} description={t('settings.blockedDatesDesc')}>
        <DateListEditor value={value.blockedDates} onChange={(blockedDates) => update({ blockedDates })} />
      </SettingBlock>

      <SettingBlock label={t('settings.yearlyHolidays')} description={t('settings.yearlyHolidaysInfo')}>
        <Box direction="vertical" gap="SP3">
          {value.holidayRules.length > 0 && (
            <div className="ds-list">
              {value.holidayRules.map((rule, index) => (
                <div key={index} className="ds-list__item">
                  <Box width="240px">
                    <Input
                      size="small"
                      value={rule.name}
                      placeholder={t('settings.holidayName')}
                      maxLength={80}
                      ariaLabel={t('settings.holidayName')}
                      onChange={(e) => update({ holidayRules: value.holidayRules.map((r, i) => (i === index ? { ...r, name: e.target.value } : r)) })}
                    />
                  </Box>
                  <Box width="96px">
                    <Input
                      size="small"
                      value={rule.monthDay}
                      placeholder="12-25"
                      ariaLabel={t('settings.monthDay')}
                      onChange={(e) => update({ holidayRules: value.holidayRules.map((r, i) => (i === index ? { ...r, monthDay: e.target.value } : r)) })}
                    />
                  </Box>
                  <div className="ds-list__actions">
                    <IconButton
                      size="small"
                      priority="secondary"
                      ariaLabel={`${t('settings.remove')} ${rule.name || rule.monthDay}`}
                      onClick={() => update({ holidayRules: value.holidayRules.filter((_, i) => i !== index) })}
                    >
                      <Delete />
                    </IconButton>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div>
            <TextButton size="small" prefixIcon={<Add />} onClick={() => update({ holidayRules: [...value.holidayRules, { name: '', monthDay: '12-25' }] })}>
              {t('settings.addHoliday')}
            </TextButton>
          </div>
        </Box>
      </SettingBlock>

      <SettingBlock label={t('settings.vacations')} description={t('settings.vacationsInfo')}>
        <Box direction="vertical" gap="SP3">
          {value.vacationRanges.length > 0 && (
            <div className="ds-list">
              {value.vacationRanges.map((range, index) => {
                const set = (patch: Partial<typeof range>) =>
                  update({ vacationRanges: value.vacationRanges.map((r, i) => (i === index ? { ...r, ...patch } : r)) });
                return (
                  <div key={index} className="ds-list__item">
                    <Box width="160px">
                      <DatePicker width="100%" size="small" value={toPicker(range.start)} onChange={(d) => set({ start: pickedDateToLocal(d) ?? range.start })} />
                    </Box>
                    <Text size="small" secondary>
                      {t('settings.to')}
                    </Text>
                    <Box width="160px">
                      <DatePicker width="100%" size="small" value={toPicker(range.end)} onChange={(d) => set({ end: pickedDateToLocal(d) ?? range.end })} />
                    </Box>
                    <Box width="200px">
                      <Input
                        size="small"
                        value={range.label}
                        placeholder={t('settings.closureLabel')}
                        maxLength={80}
                        ariaLabel={t('settings.closureLabel')}
                        onChange={(e) => set({ label: e.target.value })}
                      />
                    </Box>
                    <div className="ds-list__actions">
                      <IconButton
                        size="small"
                        priority="secondary"
                        ariaLabel={`${t('settings.remove')} ${displayDate(range.start, locale)}`}
                        onClick={() => update({ vacationRanges: value.vacationRanges.filter((_, i) => i !== index) })}
                      >
                        <Delete />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div>
            <TextButton size="small" prefixIcon={<Add />} onClick={() => update({ vacationRanges: [...value.vacationRanges, { start: today, end: today, label: '' }] })}>
              {t('settings.addClosure')}
            </TextButton>
          </div>
        </Box>
      </SettingBlock>
    </SettingGroup>
  );
};
