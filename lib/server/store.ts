import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { StoreData } from '../types';
import { createSeedStoreData } from './seed';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

let memoryCache: StoreData | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureStoreFile(): Promise<StoreData> {
  if (memoryCache) return memoryCache;

  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoreData;
    if (parsed && Array.isArray(parsed.products) && parsed.settings) {
      memoryCache = parsed;
      return parsed;
    }
  } catch {
    // Missing or unreadable store file — seed cleanly
  }

  const seeded = createSeedStoreData();
  await persistStore(seeded);
  memoryCache = seeded;
  return seeded;
}

async function persistStore(data: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, STORE_FILE);
}

export async function readStore(): Promise<StoreData> {
  const data = await ensureStoreFile();
  return structuredClone(data);
}

export async function mutateStore<T>(
  updater: (draft: StoreData) => T | Promise<T>
): Promise<T> {
  const task = writeQueue.then(async () => {
    const current = await ensureStoreFile();
    const draft = structuredClone(current);
    const result = await updater(draft);
    await persistStore(draft);
    memoryCache = draft;
    return result;
  });

  writeQueue = task.catch(() => undefined);
  return task;
}
