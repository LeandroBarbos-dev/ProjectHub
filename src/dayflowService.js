import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  collection,
  query,
  where,
  orderBy,
  limit,
} from 'firebase/firestore';

const DAYFLOW_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyB31h_AeWgHIOjaZAMdIYIMT8RmiVSxZeM',
  authDomain: 'dayflow-leandro-2026.firebaseapp.com',
  projectId: 'dayflow-leandro-2026',
  storageBucket: 'dayflow-leandro-2026.firebasestorage.app',
  messagingSenderId: '917898685385',
  appId: '1:917898685385:web:8e0480c62ebe9fd4dcd618',
};

let fbApp = null;
let fbAuth = null;
let fbDb = null;

function ensureFirebase() {
  if (!fbApp) {
    fbApp = getApps().length > 0 ? getApps()[0] : initializeApp(DAYFLOW_FIREBASE_CONFIG);
    fbAuth = getAuth(fbApp);
    fbDb = getFirestore(fbApp);
  }
  return { auth: fbAuth, db: fbDb };
}

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

function computeStreakDetails(timeLogs = [], referenceDateKey = getLocalDateKey()) {
  const minutesByDate = {};
  const activeDates = [];
  for (const l of timeLogs) {
    if (!l.date) continue;
    minutesByDate[l.date] = (minutesByDate[l.date] || 0) + (l.durationSeconds || 0) / 60;
  }
  for (const [d, mins] of Object.entries(minutesByDate)) {
    if (mins >= 15 && d <= referenceDateKey) activeDates.push(d);
  }
  if (activeDates.length === 0) {
    return { streak: 0, freezes: 0, nextFreezeIn: 5 };
  }
  activeDates.sort();
  const minLookback = shiftDateKey(referenceDateKey, -180);
  let cursor = activeDates[0] < minLookback ? minLookback : activeDates[0];

  let streak = 0;
  let freezes = 0;
  let earnCounter = 0;

  while (cursor <= referenceDateKey) {
    const isActive = (minutesByDate[cursor] || 0) >= 15;
    if (isActive) {
      streak += 1;
      earnCounter += 1;
      if (earnCounter >= 5) {
        freezes = Math.min(2, freezes + 1);
        earnCounter = 0;
      }
    } else if (cursor < referenceDateKey) {
      if (streak > 0 && freezes > 0) {
        freezes -= 1;
      } else {
        streak = 0;
        earnCounter = 0;
      }
    }
    cursor = shiftDateKey(cursor, 1);
  }

  return { streak, freezes, nextFreezeIn: 5 - earnCounter };
}

export function subscribeDayflowAuth(callback) {
  const { auth } = ensureFirebase();
  getRedirectResult(auth).catch(() => {});
  return onAuthStateChanged(auth, (user) => callback(user));
}

export async function signInDayflowGoogle() {
  const { auth } = ensureFirebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}

export async function signInDayflowGoogleRedirect() {
  const { auth } = ensureFirebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithRedirect(auth, provider);
}

export async function signOutDayflow() {
  const { auth } = ensureFirebase();
  return signOut(auth);
}

export function subscribeDayflowData(uid, onUpdate) {
  const { db } = ensureFirebase();
  if (!uid) return () => {};

  const state = {
    activeSession: null,
    activeBreak: null,
    todayMinutes: 0,
    todayLogsCount: 0,
    todayLogs: [],
    recentLogs: [],
    dayBlocks: [],
    goals: [],
    notes: [],
    streak: 0,
    freezes: 0,
    nextFreezeIn: 5,
  };

  const emit = () => onUpdate({ ...state });
  const unsubs = [];

  const activeRef = doc(db, 'users', uid, 'meta', 'activeSession');
  unsubs.push(
    onSnapshot(activeRef, (snap) => {
      state.activeSession = snap.exists() ? snap.data() : null;
      emit();
    })
  );

  const breakRef = doc(db, 'users', uid, 'meta', 'activeBreak');
  unsubs.push(
    onSnapshot(breakRef, (snap) => {
      const data = snap.exists() ? snap.data() : null;
      state.activeBreak = data && data.endTime > Date.now() ? data : null;
      emit();
    })
  );

  const todayKey = getLocalDateKey();
  const dayRef = doc(db, 'users', uid, 'days', todayKey);
  unsubs.push(
    onSnapshot(dayRef, (snap) => {
      const blocks = snap.exists() && Array.isArray(snap.data()?.blocks) ? [...snap.data().blocks] : [];
      blocks.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      state.dayBlocks = blocks;
      emit();
    })
  );

  const recentLogsQuery = query(
    collection(db, 'users', uid, 'timeLogs'),
    orderBy('startTime', 'desc'),
    limit(200)
  );
  unsubs.push(
    onSnapshot(recentLogsQuery, (snap) => {
      const allLogs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const todayLogs = allLogs.filter((l) => l.date === todayKey);
      let totalSec = 0;
      for (const l of todayLogs) totalSec += Number(l.durationSeconds) || 0;
      const sd = computeStreakDetails(allLogs, todayKey);
      state.todayMinutes = Math.round(totalSec / 60);
      state.todayLogsCount = todayLogs.length;
      state.todayLogs = todayLogs;
      state.recentLogs = allLogs;
      state.streak = sd.streak;
      state.freezes = sd.freezes;
      state.nextFreezeIn = sd.nextFreezeIn;
      emit();
    })
  );

  const goalsRef = collection(db, 'users', uid, 'goals');
  unsubs.push(
    onSnapshot(goalsRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      state.goals = list;
      emit();
    })
  );

  const notesQuery = query(collection(db, 'users', uid, 'notes'), orderBy('updatedAt', 'desc'), limit(25));
  unsubs.push(
    onSnapshot(notesQuery, (snap) => {
      state.notes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    })
  );

  return () => unsubs.forEach((u) => u());
}

export async function startDayflowFocus(uid, projectName, category = 'projetos', blockId = '') {
  const { db } = ensureFirebase();
  if (!uid) throw new Error('Faça login no Dayflow primeiro.');

  await clearDayflowBreak(uid).catch(() => {});

  const activeRef = doc(db, 'users', uid, 'meta', 'activeSession');
  const existing = await getDoc(activeRef);
  if (existing.exists()) {
    await stopDayflowFocus(uid, existing.data(), { markDone: false });
  }

  const startTime = Date.now();
  const dateKey = getLocalDateKey();
  const title = blockId ? projectName : `Projeto: ${projectName}`;
  const session = {
    blockId,
    date: dateKey,
    title,
    category,
    plannedMinutes: 30,
    groupId: '',
    groupTaskId: '',
    startTime,
    source: 'project-hub',
  };
  await setDoc(activeRef, session);

  if (blockId) {
    const dayRef = doc(db, 'users', uid, 'days', dateKey);
    const daySnap = await getDoc(dayRef);
    if (daySnap.exists() && Array.isArray(daySnap.data()?.blocks)) {
      const nextBlocks = daySnap.data().blocks.map((b) =>
        b.id === blockId ? { ...b, status: 'active' } : b
      );
      await setDoc(dayRef, { date: dateKey, blocks: nextBlocks, updatedAt: Date.now() }, { merge: true });
    }
  }

  return session;
}

export async function stopDayflowFocus(uid, sessionOverride = null, { markDone = true } = {}) {
  const { db } = ensureFirebase();
  if (!uid) return null;

  const activeRef = doc(db, 'users', uid, 'meta', 'activeSession');
  let session = sessionOverride;
  if (!session) {
    const snap = await getDoc(activeRef);
    if (!snap.exists()) return null;
    session = snap.data();
  }

  const endTime = Date.now();
  const durationSeconds = Math.max(1, Math.round((endTime - (session.startTime || endTime)) / 1000));
  const logId = `log_${endTime}_${Math.random().toString(36).slice(2, 7)}`;
  const sessionDate = session.date || getLocalDateKey();

  await setDoc(doc(db, 'users', uid, 'timeLogs', logId), {
    id: logId,
    date: sessionDate,
    blockId: session.blockId || '',
    title: session.title || 'Foco no Project Hub',
    category: session.category || 'projetos',
    startTime: session.startTime || endTime,
    endTime,
    durationSeconds,
    createdAt: endTime,
  });

  if (session.blockId) {
    const dayRef = doc(db, 'users', uid, 'days', sessionDate);
    const daySnap = await getDoc(dayRef);
    if (daySnap.exists() && Array.isArray(daySnap.data()?.blocks)) {
      const nextStatus = markDone ? 'done' : 'pending';
      const nextBlocks = daySnap.data().blocks.map((b) =>
        b.id === session.blockId ? { ...b, status: nextStatus } : b
      );
      await setDoc(dayRef, { date: sessionDate, blocks: nextBlocks, updatedAt: Date.now() }, { merge: true });
    }
  }

  await deleteDoc(activeRef);
  return { durationSeconds, title: session.title };
}

export async function startDayflowBreak(uid, minutes = 10) {
  const { db } = ensureFirebase();
  if (!uid) return null;
  const mins = Math.max(1, Number(minutes) || 10);
  const brk = {
    id: `brk_${Date.now()}`,
    minutes: mins,
    startTime: Date.now(),
    endTime: Date.now() + mins * 60 * 1000,
    nextBlockId: '',
    nextBlockTitle: '',
  };
  await setDoc(doc(db, 'users', uid, 'meta', 'activeBreak'), brk);
  return brk;
}

export async function clearDayflowBreak(uid) {
  const { db } = ensureFirebase();
  if (!uid) return;
  await deleteDoc(doc(db, 'users', uid, 'meta', 'activeBreak'));
}

export async function addDayflowNote(uid, title, body) {
  const { db } = ensureFirebase();
  if (!uid || (!title.trim() && !body.trim())) return null;
  const id = `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = Date.now();
  const note = {
    id,
    title: title.trim() || 'Nota rápida',
    content: body.trim(),
    body: body.trim(),
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'users', uid, 'notes', id), note);
  return note;
}

export async function deleteDayflowNote(uid, noteId) {
  const { db } = ensureFirebase();
  if (!uid || !noteId) return;
  await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
}

export async function toggleDayflowBlockDone(uid, blockId) {
  const { db } = ensureFirebase();
  if (!uid) return;
  const dateKey = getLocalDateKey();
  const dayRef = doc(db, 'users', uid, 'days', dateKey);
  const snap = await getDoc(dayRef);
  if (!snap.exists()) return;
  const blocks = Array.isArray(snap.data()?.blocks) ? [...snap.data().blocks] : [];
  const nextBlocks = blocks.map((b) =>
    b.id === blockId ? { ...b, status: b.status === 'done' ? 'pending' : 'done' } : b
  );
  await setDoc(dayRef, { date: dateKey, blocks: nextBlocks, updatedAt: Date.now() }, { merge: true });
}

export async function addQuickDayflowBlock(uid, title, category = 'projetos', plannedMinutes = 30) {
  const { db } = ensureFirebase();
  if (!uid || !title.trim()) return null;

  const dateKey = getLocalDateKey();
  const dayRef = doc(db, 'users', uid, 'days', dateKey);
  const snap = await getDoc(dayRef);
  const currentBlocks = snap.exists() && Array.isArray(snap.data()?.blocks) ? [...snap.data().blocks] : [];

  const newBlock = {
    id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: title.trim(),
    category,
    plannedMinutes: Number(plannedMinutes) || 30,
    status: 'pending',
    order: currentBlocks.length,
    goalId: '',
    notes: 'Criado via Project Hub',
    aiFootnote: '',
    recurringId: '',
  };

  await setDoc(
    dayRef,
    {
      date: dateKey,
      blocks: [...currentBlocks, newBlock],
      updatedAt: Date.now(),
    },
    { merge: true }
  );

  return newBlock;
}

export async function sendTaskToDayflowToday(uid, projectName, taskText, category = 'projetos') {
  return addQuickDayflowBlock(uid, `[${projectName}] ${taskText}`, category, 30);
}
