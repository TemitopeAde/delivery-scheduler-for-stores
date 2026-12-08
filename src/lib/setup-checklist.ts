export const SETUP_CHECKLIST_IDS = [
  'checkout',
  'hours',
  'methods',
  'rules',
  'enabled',
  'order-fields',
  'test',
] as const;

export type SetupChecklistId = (typeof SETUP_CHECKLIST_IDS)[number];

export function normalizeSetupChecklist(value: unknown): SetupChecklistId[] {
  if (!Array.isArray(value)) return [];
  const completed = new Set(value);
  return SETUP_CHECKLIST_IDS.filter((id) => completed.has(id));
}
