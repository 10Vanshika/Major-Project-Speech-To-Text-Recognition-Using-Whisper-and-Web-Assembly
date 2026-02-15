import { openDB, type IDBPDatabase } from 'idb'
import type { CachedModel, TranscriptEntry } from '@/types'

const DB_NAME = 'whisper-stt'
const DB_VERSION = 1

interface STTDatabase {
  models: {
    key: string
    value: CachedModel
  }
  transcripts: {
    key: string
    value: TranscriptEntry
    indexes: { 'by-date': number }
  }
}

let dbPromise: Promise<IDBPDatabase<STTDatabase>> | null = null

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<STTDatabase>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('models')) {
          db.createObjectStore('models', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('transcripts')) {
          const store = db.createObjectStore('transcripts', { keyPath: 'id' })
          store.createIndex('by-date', 'createdAt')
        }
      },
    })
  }
  return dbPromise
}

// ─── Model Cache ────────────────────────────────────────────────────

export async function getCachedModel(id: string): Promise<CachedModel | undefined> {
  const db = await getDB()
  return db.get('models', id)
}

export async function cacheModel(model: CachedModel): Promise<void> {
  const db = await getDB()
  await db.put('models', model)
}

export async function deleteCachedModel(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('models', id)
}

export async function getAllCachedModels(): Promise<CachedModel[]> {
  const db = await getDB()
  return db.getAll('models')
}

export async function clearModelCache(): Promise<void> {
  const db = await getDB()
  await db.clear('models')
}

// ─── Transcript History ─────────────────────────────────────────────

export async function saveTranscript(entry: TranscriptEntry): Promise<void> {
  const db = await getDB()
  await db.put('transcripts', entry)
}

export async function getTranscript(id: string): Promise<TranscriptEntry | undefined> {
  const db = await getDB()
  return db.get('transcripts', id)
}

export async function getAllTranscripts(): Promise<TranscriptEntry[]> {
  const db = await getDB()
  const all = await db.getAllFromIndex('transcripts', 'by-date')
  return all.reverse()
}

export async function deleteTranscript(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('transcripts', id)
}

export async function clearTranscripts(): Promise<void> {
  const db = await getDB()
  await db.clear('transcripts')
}
