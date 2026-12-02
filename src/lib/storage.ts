import { openDB, type IDBPDatabase } from 'idb';
import type { DailyProgress, LifetimeStats, PdfMetadata, UserSettings } from '../types';

const DB_NAME = 'readgate_db';
const DB_VERSION = 1;
const STORE_FILES = 'files';
const STORE_STATE = 'state';
const SETTINGS_KEY = 'readgate_settings_v1';

interface ReadGateDB {
  files: {
    key: string;
    value: {
      id: string;
      buffer: ArrayBuffer;
      metadata: PdfMetadata;
    };
  };
  state: {
    key: string;
    value: unknown;
  };
}

let dbPromise: Promise<IDBPDatabase<ReadGateDB>> | null = null;

function getDb(): Promise<IDBPDatabase<ReadGateDB>> {
  if (!dbPromise) {
    dbPromise = openDB<ReadGateDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_FILES)) {
          db.createObjectStore(STORE_FILES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
      },
    });
  }
  return dbPromise;
}

export const DEFAULT_SETTINGS: UserSettings = {
  readingMode: 'pdf',
  physicalBookTitle: 'My Physical Book',
  physicalSecondsPerPage: 30,
  theme: 'dark',
  font: 'serif',
  ambientSound: 'none',
  muted: false,
  dailyDeadline: '22:00',
  streakGoal: 7,
  dailyBreakCapMinutes: 30,
  grandRewardTitle: 'Guilt-free movie night & favorite dessert',
  friendEmail: '',
  emailNotifyEnabled: false,
  onboardingCompleted: false,
};

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

export async function savePdfFile(buffer: ArrayBuffer, metadata: PdfMetadata): Promise<void> {
  const db = await getDb();
  await db.put(STORE_FILES, {
    id: 'active_pdf',
    buffer,
    metadata,
  });
}

export async function loadPdfFile(): Promise<{ buffer: ArrayBuffer; metadata: PdfMetadata } | null> {
  const db = await getDb();
  const record = await db.get(STORE_FILES, 'active_pdf');
  if (!record) return null;
  return { buffer: record.buffer, metadata: record.metadata };
}

export async function saveDailyProgress(progress: DailyProgress): Promise<void> {
  const db = await getDb();
  await db.put(STORE_STATE, progress, 'daily_progress');
}

export async function loadDailyProgress(): Promise<DailyProgress | null> {
  const db = await getDb();
  const data = await db.get(STORE_STATE, 'daily_progress');
  return (data as DailyProgress | undefined) ?? null;
}

export async function saveLifetimeStats(stats: LifetimeStats): Promise<void> {
  const db = await getDb();
  await db.put(STORE_STATE, stats, 'lifetime_stats');
}

export async function loadLifetimeStats(): Promise<LifetimeStats | null> {
  const db = await getDb();
  const data = await db.get(STORE_STATE, 'lifetime_stats');
  return (data as LifetimeStats | undefined) ?? null;
}
