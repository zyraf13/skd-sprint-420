import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import type { ErrorLogItem } from '@/types/study';
import type { PersistedData } from '@/store/useStudyStore';
import { getFirebaseDb } from './firebase';

/** Hapus properti `undefined` secara rekursif karena Firestore menolak nilai undefined */
function stripUndefined<T>(val: T): T {
  if (Array.isArray(val)) return val.map(stripUndefined) as unknown as T;
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefined(v);
    }
    return out as T;
  }
  return val;
}

export interface CloudLoadResult {
  onboarded: boolean;
  data: PersistedData;
}

export async function loadUserCloudData(uid: string): Promise<CloudLoadResult | null> {
  const db = getFirebaseDb();
  if (!db) return null;
  const userSnap = await getDoc(doc(db, 'users', uid));
  if (!userSnap.exists()) return null;

  const raw = userSnap.data() as Partial<PersistedData> & { onboarded?: boolean };
  const errSnap = await getDocs(collection(db, 'users', uid, 'errorLogs'));
  const errors: ErrorLogItem[] = errSnap.docs
    .map((d) => d.data() as ErrorLogItem)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  if (!raw.profile || !Array.isArray(raw.schedule) || !Array.isArray(raw.tryouts)) {
    return null;
  }

  return {
    onboarded: Boolean(raw.onboarded),
    data: {
      accountId: uid,
      profile: raw.profile,
      schedule: raw.schedule,
      tryouts: raw.tryouts,
      errors,
      customSheets: Array.isArray(raw.customSheets) ? raw.customSheets : [],
      drillSessions: Array.isArray(raw.drillSessions) ? raw.drillSessions : [],
      activityDates: Array.isArray(raw.activityDates) ? raw.activityDates : [],
    },
  };
}

export async function saveUserDoc(uid: string, data: PersistedData, onboarded = true): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const payload = stripUndefined({
    onboarded,
    profile: data.profile,
    schedule: data.schedule,
    tryouts: data.tryouts,
    customSheets: data.customSheets,
    drillSessions: data.drillSessions,
    activityDates: data.activityDates,
    updatedAt: new Date().toISOString(),
  });
  await setDoc(doc(db, 'users', uid), payload);
}

export async function upsertErrorLogCloud(uid: string, item: ErrorLogItem): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'errorLogs', item.id), stripUndefined(item));
}

export async function deleteErrorLogCloud(uid: string, errorId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, 'users', uid, 'errorLogs', errorId));
}

export async function replaceErrorLogsCloud(uid: string, items: ErrorLogItem[]): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const col = collection(db, 'users', uid, 'errorLogs');
  const existing = await getDocs(col);
  const keep = new Set(items.map((i) => i.id));
  await Promise.all([
    ...existing.docs.filter((d) => !keep.has(d.id)).map((d) => deleteDoc(d.ref)),
    ...items.map((i) => setDoc(doc(db, 'users', uid, 'errorLogs', i.id), stripUndefined(i))),
  ]);
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

/** Debounce 700ms agar klik checklist beruntun cukup 1× tulis ke Firestore */
export function scheduleUserDocSave(uid: string, data: PersistedData, onboarded = true) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void saveUserDoc(uid, data, onboarded).catch(() => {
      /* gagal sync sementara; tetap aman di cache lokal */
    });
  }, 700);
}
