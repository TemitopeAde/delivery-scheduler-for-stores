import { COLLECTIONS, SETTINGS_ITEM_ID, SETTINGS_SCHEMA_VERSION } from '../constants';
import { DEFAULT_SETTINGS_INPUT } from '../defaults';
import { normalizeSetupChecklist, type SetupChecklistId } from '../setup-checklist';
import { db, toDate, withRetry } from './data';
import { loadSettings } from './settings-repo';

type Item = Record<string, unknown>;

function itemToSettings(item: Item) {
  return {
    _id: SETTINGS_ITEM_ID,
    enabled: DEFAULT_SETTINGS_INPUT.enabled,
    requiredMode: DEFAULT_SETTINGS_INPUT.requiredMode,
    timezone: DEFAULT_SETTINGS_INPUT.timezone,
    fulfilmentMethods: { delivery: DEFAULT_SETTINGS_INPUT.delivery, pickup: DEFAULT_SETTINGS_INPUT.pickup },
    minNoticeMinutes: DEFAULT_SETTINGS_INPUT.minNoticeMinutes,
    maxDaysAhead: DEFAULT_SETTINGS_INPUT.maxDaysAhead,
    sameDayEnabled: DEFAULT_SETTINGS_INPUT.sameDayEnabled,
    cutoffRules: DEFAULT_SETTINGS_INPUT.cutoff,
    slotRules: DEFAULT_SETTINGS_INPUT.slots,
    blockedDates: DEFAULT_SETTINGS_INPUT.blockedDates,
    holidayRules: { items: DEFAULT_SETTINGS_INPUT.holidayRules },
    vacationRanges: { items: DEFAULT_SETTINGS_INPUT.vacationRanges },
    holdMinutes: DEFAULT_SETTINGS_INPUT.holdMinutes,
    appearance: DEFAULT_SETTINGS_INPUT.appearance,
    translations: DEFAULT_SETTINGS_INPUT.translations,
    notificationSettings: DEFAULT_SETTINGS_INPUT.notificationSettings,
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    settingsRevision: 0,
    configured: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...item,
  };
}

export async function getSetupChecklist(): Promise<SetupChecklistId[]> {
  const item = (await withRetry(() => db.get(COLLECTIONS.settings, SETTINGS_ITEM_ID))) as Item | null;
  return normalizeSetupChecklist(item?.setupChecklist);
}

export async function saveSetupChecklist(completed: SetupChecklistId[]): Promise<SetupChecklistId[]> {
  const existing = (await withRetry(() => db.get(COLLECTIONS.settings, SETTINGS_ITEM_ID))) as Item | null;
  const item = existing ?? itemToSettings({});
  const settings = await loadSettings();
  await withRetry(() => db.save(COLLECTIONS.settings, {
    ...item,
    _id: SETTINGS_ITEM_ID,
    setupChecklist: normalizeSetupChecklist(completed),
    configured: existing ? item.configured !== false : false,
    schemaVersion: item.schemaVersion ?? SETTINGS_SCHEMA_VERSION,
    settingsRevision: item.settingsRevision ?? settings.settingsRevision,
    createdAt: existing ? (toDate(item.createdAt) ?? new Date()) : new Date(),
    updatedAt: new Date(),
  }));
  return normalizeSetupChecklist(completed);
}
