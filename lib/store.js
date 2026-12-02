"use client";

import { useSyncExternalStore } from "react";
import SEED from "./seed";
import { supabaseBrowser } from "./supabase";

const KEY = "dava-portfolio:v2";
const SINGLE_ID = 1;
const DB_NAME = "DavaPortfolioDB";
const DB_STORE = "content_store";

let data = null;
let snapshot = null;
let ssrSeeded = false;
let hydrating = false;
let lastHydrateAt = 0;
let realtimeBound = false;
let isSavingRemote = false;

let localBackup = null;
let syncStatus = {
  state: "idle", // "idle" | "syncing" | "saving" | "synced" | "error"
  source: "seed", // "supabase" | "seed" | "offline"
  lastSyncedAt: 0,
  error: null,
  hasLocalBackup: false,
};
let syncSnapshot = syncStatus;

const listeners = new Set();
const syncListeners = new Set();

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function merge(base, patch) {
  if (Array.isArray(patch)) return clone(patch);
  if (patch && typeof patch === "object") {
    const out =
      base && typeof base === "object" && !Array.isArray(base) ? { ...base } : {};
    for (const key of Object.keys(patch)) {
      out[key] = merge(out[key], patch[key]);
    }
    return out;
  }
  return patch === undefined ? base : patch;
}

function stripMeta(obj) {
  if (!obj || typeof obj !== "object") return obj;
  const copy = { ...obj };
  delete copy._localAt;
  delete copy._unsynced;
  delete copy.updatedAt;
  delete copy.source;
  delete copy.offline;
  delete copy.error;
  return copy;
}

function openIDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      return reject(new Error("No IndexedDB"));
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

async function getIDB(key) {
  try {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readonly");
      const storeObj = tx.objectStore(DB_STORE);
      const req = storeObj.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function setIDB(key, val) {
  try {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      const storeObj = tx.objectStore(DB_STORE);
      const req = storeObj.put(val, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {}
}

async function deleteIDB(key) {
  try {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      const storeObj = tx.objectStore(DB_STORE);
      const req = storeObj.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {}
}

function fromRemote(row) {
  if (!row) return null;
  return {
    profile: row.profile ?? SEED.profile,
    skills: row.skills ?? SEED.skills,
    marquee: row.marquee ?? SEED.marquee,
    techStack: row.techStack ?? row.tech_stack ?? SEED.techStack,
    projects: row.projects ?? SEED.projects,
    experience: row.experience ?? SEED.experience,
    certificates: row.certificates ?? SEED.certificates,
    gallery: Array.isArray(row.gallery) ? row.gallery : [],
    messages: row.messages ?? SEED.messages,
    settings: row.settings ?? SEED.settings,
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

function setSyncStatus(patch) {
  syncStatus = { ...syncStatus, ...patch };
  syncSnapshot = syncStatus;
  syncListeners.forEach((listener) => listener());
}

function persistCache(payload, { unsynced = false } = {}) {
  if (!payload || typeof window === "undefined") return;
  const toSave = { ...stripMeta(payload), _unsynced: unsynced, _cachedAt: Date.now() };
  setIDB(KEY, toSave);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(toSave));
  } catch {}
}

function clearLocalDraftFlag() {
  localBackup = null;
  setSyncStatus({ hasLocalBackup: false });
}

function detectLocalBackup(stored, serverData) {
  if (!stored || !serverData) return;
  // Detect if browser holds an older unsynced edit (_unsynced or legacy _localAt)
  // whose content differs from what Supabase currently serves.
  const hasLegacyMarker = Boolean(stored._unsynced || stored._localAt);
  if (!hasLegacyMarker) return;

  const cleanLocal = merge(SEED, stripMeta(stored));
  const cleanServer = stripMeta(serverData);
  const differs =
    JSON.stringify(cleanLocal.projects) !== JSON.stringify(cleanServer.projects) ||
    JSON.stringify(cleanLocal.certificates) !== JSON.stringify(cleanServer.certificates) ||
    JSON.stringify(cleanLocal.gallery) !== JSON.stringify(cleanServer.gallery) ||
    JSON.stringify(cleanLocal.profile) !== JSON.stringify(cleanServer.profile) ||
    JSON.stringify(cleanLocal.experience) !== JSON.stringify(cleanServer.experience);

  if (differs) {
    localBackup = cleanLocal;
    setSyncStatus({ hasLocalBackup: true });
  }
}

function applyRemote(row, { source = "supabase", updatedAt = Date.now() } = {}) {
  const next = fromRemote(row);
  if (!next) return;
  data = next;
  snapshot = data;
  persistCache(next, { unsynced: false });
  setSyncStatus({
    state: "synced",
    source,
    lastSyncedAt: updatedAt || Date.now(),
    error: null,
  });
  notify();
}

async function persistRemote(payload) {
  isSavingRemote = true;
  setSyncStatus({ state: "saving", error: null });

  try {
    const res = await fetch("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stripMeta(payload)),
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.error || body.offline) {
      const msg =
        body?.error ||
        `Server gagal menyimpan (HTTP ${res.status}). Pastikan konfigurasi Supabase di server sudah benar.`;
      persistCache(payload, { unsynced: true });
      localBackup = clone(payload);
      setSyncStatus({
        state: "error",
        error: msg,
        hasLocalBackup: true,
      });
      return { ok: false, error: msg };
    }

    applyRemote(body, {
      source: body.source || "supabase",
      updatedAt: body.updatedAt || Date.now(),
    });
    clearLocalDraftFlag();
    return { ok: true };
  } catch (err) {
    const msg = err?.message || "Koneksi ke server gagal saat menyimpan.";
    persistCache(payload, { unsynced: true });
    localBackup = clone(payload);
    setSyncStatus({
      state: "error",
      error: msg,
      hasLocalBackup: true,
    });
    return { ok: false, error: msg };
  } finally {
    isSavingRemote = false;
  }
}

function bindRealtime() {
  if (realtimeBound || typeof window === "undefined") return;
  realtimeBound = true;
  try {
    const client = supabaseBrowser();
    if (!client) return;
    client
      .channel("content-sync")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "content",
          filter: `id=eq.${SINGLE_ID}`,
        },
        (payload) => {
          if (payload.new && !isSavingRemote) {
            const ts = payload.new.updated_at
              ? new Date(payload.new.updated_at).getTime()
              : Date.now();
            applyRemote(payload.new, { source: "supabase", updatedAt: ts });
          }
        }
      )
      .subscribe();

    // Re-sync whenever tab regains focus so cross-device edits appear immediately
    const onVisible = () => {
      if (document.visibilityState === "visible" && !isSavingRemote) {
        if (Date.now() - lastHydrateAt > 8000) {
          hydrateFromServer({ silent: true });
        }
      }
    };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
  } catch {}
}

async function hydrateFromServer({ silent = false } = {}) {
  if (hydrating || typeof window === "undefined") return;
  hydrating = true;
  lastHydrateAt = Date.now();
  if (!silent) {
    setSyncStatus({ state: "syncing" });
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`/api/content?t=${Date.now()}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    const remote = await res.json().catch(() => null);

    if (res.ok && remote && !remote.error && !remote.offline) {
      applyRemote(remote, {
        source: remote.source || "supabase",
        updatedAt: remote.updatedAt || Date.now(),
      });
      // Check if browser had unsynced local edits sitting in storage
      const idbStored = await getIDB(KEY);
      if (idbStored) {
        detectLocalBackup(idbStored, data);
      } else {
        try {
          const raw = window.localStorage.getItem(KEY);
          if (raw) detectLocalBackup(JSON.parse(raw), data);
        } catch {}
      }
    } else {
      const errMsg =
        remote?.error ||
        `Gagal memuat dari server (HTTP ${res.status}). Periksa environment variable Supabase.`;
      setSyncStatus({
        state: "error",
        source: "offline",
        error: errMsg,
      });
    }
  } catch (err) {
    setSyncStatus({
      state: "error",
      source: "offline",
      error: err?.name === "AbortError" ? "Koneksi database timeout (15s)." : err?.message || "Gagal sinkronisasi.",
    });
  } finally {
    hydrating = false;
    window.clearTimeout(timeout);
    bindRealtime();
  }
}

function init() {
  if (data !== null) return data;
  data = clone(SEED);
  snapshot = data;

  if (typeof window !== "undefined") {
    hydrateFromServer();
  }
  return data;
}

function update(mutator) {
  init();
  const draft = clone(data);
  const next = typeof mutator === "function" ? mutator(draft) : mutator;
  if (!next) return Promise.resolve({ ok: false });
  const cleanNext = stripMeta(next);
  data = cleanNext;
  snapshot = data;
  persistCache(cleanNext, { unsynced: true });
  notify();
  return persistRemote(cleanNext);
}

export const store = {
  hydrateFromSSR(initialData, serverMeta = {}) {
    if (!initialData) return;
    // On server, always apply fresh initialData per request (module scope persists in Node).
    // On client, apply only once before client-side hydration takes over.
    if (typeof window !== "undefined") {
      if (ssrSeeded) return;
      ssrSeeded = true;
    }
    const clean = fromRemote(initialData);
    if (!clean) return;
    data = clean;
    snapshot = data;
    syncStatus = {
      state: serverMeta.offline ? "error" : "synced",
      source: serverMeta.offline ? "offline" : initialData.source || "supabase",
      lastSyncedAt: initialData.updatedAt || Date.now(),
      error: serverMeta.error || null,
      hasLocalBackup: syncStatus.hasLocalBackup,
    };
    syncSnapshot = syncStatus;
  },
  syncOnMount() {
    if (typeof window === "undefined") return;
    hydrateFromServer({ silent: true });
  },
  subscribe(listener) {
    init();
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  subscribeSync(listener) {
    init();
    syncListeners.add(listener);
    return () => syncListeners.delete(listener);
  },
  getSnapshot() {
    init();
    return snapshot;
  },
  getServerSnapshot() {
    return snapshot || SEED;
  },
  getSyncSnapshot() {
    return syncSnapshot;
  },
  getSyncServerSnapshot() {
    return syncSnapshot;
  },
  update,
  async addMessage(msg) {
    init();
    // Optimistically update local messages
    const nextMessages = [msg, ...(data.messages || [])];
    data = { ...data, messages: nextMessages };
    snapshot = data;
    notify();

    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { ok: false, error: err?.error || "Gagal mengirim pesan ke server." };
      }
      const result = await res.json();
      if (Array.isArray(result.messages)) {
        data = { ...data, messages: result.messages };
        snapshot = data;
        notify();
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Koneksi gagal." };
    }
  },
  async pullFromCloud() {
    hydrating = false;
    await hydrateFromServer();
  },
  async pushLocalBackupToCloud() {
    if (!localBackup) return { ok: false, error: "Tidak ada data lokal tertunda." };
    const payload = clone(localBackup);
    data = payload;
    snapshot = data;
    notify();
    return persistRemote(payload);
  },
  dismissLocalBackup() {
    if (data) persistCache(data, { unsynced: false });
    clearLocalDraftFlag();
  },
  async resetAll() {
    data = clone(SEED);
    snapshot = data;
    deleteIDB(KEY);
    try {
      window.localStorage.removeItem(KEY);
    } catch {}
    notify();
    setSyncStatus({ state: "saving", error: null });
    try {
      const res = await fetch("/api/content", { method: "DELETE" });
      if (res.ok) {
        const body = await res.json();
        applyRemote(body, { source: "supabase", updatedAt: body.updatedAt || Date.now() });
      }
    } catch {}
  },
};

export function useData() {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
}

export function useSyncStatus() {
  return useSyncExternalStore(
    store.subscribeSync,
    store.getSyncSnapshot,
    store.getSyncServerSnapshot
  );
}

export function upsertItem(collection, item, id) {
  return store.update((draft) => {
    const list = draft[collection] || [];
    const finalId = id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
    const entry = { ...item, id: finalId };
    const idx = list.findIndex((row) => row.id === finalId);
    if (idx >= 0) list[idx] = entry;
    else list.unshift(entry);
    draft[collection] = list;
    return draft;
  });
}

export function removeItem(collection, id) {
  return store.update((draft) => {
    draft[collection] = (draft[collection] || []).filter((row) => row.id !== id);
    return draft;
  });
}
