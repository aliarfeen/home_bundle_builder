import { Router, type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { applyQuantityMaximums } from '../../shared/quantities.js';
import type { BundleConfig, SavedSystemRecord } from '../../shared/types.js';

const DATA_DIR = path.resolve(process.cwd(), 'server/data');
const BUNDLE_DATA_PATH = path.join(DATA_DIR, 'bundleData.json');
const SAVED_SYSTEMS_PATH = path.join(DATA_DIR, 'savedSystems.json');

const MAX_ID_LENGTH = 100;

export const bundleRouter = Router();
let pendingSave = Promise.resolve();

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= MAX_ID_LENGTH;
}

bundleRouter.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

async function readBundleConfig(): Promise<BundleConfig> {
  const raw = await fs.readFile(BUNDLE_DATA_PATH, 'utf-8');
  return JSON.parse(raw) as BundleConfig;
}

bundleRouter.get('/bundle', async (_req: Request, res: Response) => {
  try {
    res.json(await readBundleConfig());
  } catch (error) {
    console.error('Failed to read bundleData.json:', error);
    res.status(500).json({ error: 'Failed to load bundle configuration' });
  }
});

async function readSavedSystems(): Promise<Record<string, SavedSystemRecord>> {
  try {
    const raw = await fs.readFile(SAVED_SYSTEMS_PATH, 'utf-8');
    return JSON.parse(raw) as Record<string, SavedSystemRecord>;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return {};
    }
    throw error;
  }
}

function saveSystem(record: SavedSystemRecord): Promise<SavedSystemRecord> {
  // Each write must read the file after the previous replacement completes.
  const save = pendingSave.then(async () => {
    const systems = await readSavedSystems();
    const existing = Object.hasOwn(systems, record.id) ? systems[record.id] : undefined;
    if (existing && Date.parse(existing.savedAt) > Date.parse(record.savedAt)) {
      return existing;
    }

    const next = { ...systems, [record.id]: record };
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tempPath = `${SAVED_SYSTEMS_PATH}.${randomUUID()}.tmp`;
    try {
      await fs.writeFile(tempPath, JSON.stringify(next, null, 2), 'utf-8');
      await fs.rename(tempPath, SAVED_SYSTEMS_PATH);
    } catch (error) {
      await fs.rm(tempPath, { force: true }).catch((cleanupError) => {
        console.error('Failed to remove temporary save file:', cleanupError);
      });
      throw error;
    }
    return record;
  });
  pendingSave = save.then(() => undefined, () => undefined);
  return save;
}

bundleRouter.get('/saved-systems/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    res.status(400).json({ error: 'Invalid system id' });
    return;
  }

  try {
    const systems = await readSavedSystems();
    const record = Object.hasOwn(systems, id) ? systems[id] : undefined;
    if (!record) {
      res.status(404).json({ error: 'Saved system not found' });
      return;
    }
    res.json(record);
  } catch (error) {
    console.error('Failed to read savedSystems.json:', error);
    res.status(500).json({ error: 'Failed to load saved system' });
  }
});

bundleRouter.put('/saved-systems/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    res.status(400).json({ error: 'Invalid system id' });
    return;
  }

  const body = req.body as
    | { quantities?: unknown; activeVariants?: unknown; savedAt?: unknown }
    | undefined;
  if (!body || typeof body.quantities !== 'object' || body.quantities === null || Array.isArray(body.quantities)) {
    res.status(400).json({ error: 'Request body must include a quantities object' });
    return;
  }

  const sanitizedQuantities: Record<string, number> = {};
  for (const [key, value] of Object.entries(body.quantities)) {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      res.status(400).json({
        error: `Invalid quantity for "${key}": must be a non-negative integer`,
      });
      return;
    }
    if (value > 0) {
      sanitizedQuantities[key] = value;
    }
  }

  const sanitizedVariants: Record<string, string> = {};
  if (body.activeVariants && typeof body.activeVariants === 'object' && !Array.isArray(body.activeVariants)) {
    for (const [productId, variantId] of Object.entries(body.activeVariants)) {
      if (typeof variantId === 'string') {
        sanitizedVariants[productId] = variantId;
      }
    }
  }

  // Keep the client's timestamp so local vs. remote copies compare consistently.
  const savedAt =
    typeof body.savedAt === 'string' && !Number.isNaN(Date.parse(body.savedAt))
      ? body.savedAt
      : new Date().toISOString();

  try {
    const config = await readBundleConfig();
    const record = await saveSystem({
      id,
      version: 1,
      quantities: applyQuantityMaximums(config.products, sanitizedQuantities),
      activeVariants: sanitizedVariants,
      savedAt,
    });
    res.status(200).json(record);
  } catch (error) {
    console.error('Failed to save system:', error);
    res.status(500).json({ error: 'Failed to save system' });
  }
});
