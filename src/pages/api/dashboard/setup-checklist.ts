import type { APIRoute } from 'astro';
import { z } from 'zod';
import { SETUP_CHECKLIST_IDS } from '../../../lib/setup-checklist';
import { handler, json, readJson } from '../../../lib/server/http';
import { getSetupChecklist, saveSetupChecklist } from '../../../lib/server/setup-checklist-repo';

const checklistSchema = z.object({ completed: z.array(z.enum(SETUP_CHECKLIST_IDS)).max(SETUP_CHECKLIST_IDS.length) });

export const GET: APIRoute = handler('dashboard', 'setup-checklist.get', async () =>
  json({ completed: await getSetupChecklist() }),
);

export const PUT: APIRoute = handler('dashboard', 'setup-checklist.put', async (request) => {
  const { completed } = checklistSchema.parse(await readJson(request));
  return json({ completed: await saveSetupChecklist(completed) });
});
