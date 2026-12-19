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
    todayMinutes: 0,
    todayLogsCount: 0,
    todayLogs: [],
    dayBlocks: [],
    goals: [],
    streak: 0,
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

  const logsQuery = query(collection(db, 'users', uid, 'timeLogs'), where('date', '==', todayKey));
  unsubs.push(
    onSnapshot(logsQuery, (snap) => {
      let totalSec = 0;
      const logs = [];
      snap.forEach((d) => {
        const data = d.data();
        totalSec += Number(data?.durationSeconds) || 0;
        logs.push({ id: d.id, ...data });
      });
      logs.sort((a, b) => (b.startTime || 0) - (a.startTime || 0));
      state.todayMinutes = Math.round(totalSec / 60);
      state.todayLogsCount = logs.length;
      state.todayLogs = logs;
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

  const profileRef = doc(db, 'profiles', uid);
  unsubs.push(
    onSnapshot(profileRef, (snap) => {
      if (snap.exists()) {
        state.streak = Number(snap.data()?.streak) || 0;
        emit();
      }
    })
  );

  return () => unsubs.forEach((u) => u());
}

export async function startDayflowFocus(uid, projectName, category = 'projetos', blockId = '') {
  const { db } = ensureFirebase();
  if (!uid) throw new Error('Faça login no Dayflow primeiro.');

  const activeRef = doc(db, 'users', uid, 'meta', 'activeSession');
  const existing = await getDoc(activeRef);
  if (existing.exists()) {
    await stopDayflowFocus(uid, existing.data());
  }

  const startTime = Date.now();
  const title = blockId ? projectName : `Projeto: ${projectName}`;
  const session = {
    blockId,
    date: getLocalDateKey(),
    title,
    category,
    plannedMinutes: 30,
    groupId: '',
    groupTaskId: '',
    startTime,
    source: 'project-hub',
  };
  await setDoc(activeRef, session);
  return session;
}

export async function stopDayflowFocus(uid, sessionOverride = null) {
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

  await setDoc(doc(db, 'users', uid, 'timeLogs', logId), {
    id: logId,
    date: session.date || getLocalDateKey(),
    blockId: session.blockId || '',
    title: session.title || 'Foco no Project Hub',
    category: session.category || 'projetos',
    startTime: session.startTime || endTime,
    endTime,
    durationSeconds,
    createdAt: endTime,
  });

  await deleteDoc(activeRef);
  return { durationSeconds, title: session.title };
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
