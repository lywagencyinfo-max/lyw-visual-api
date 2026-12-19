"use client";

import { useCallback, useEffect, useState } from "react";
import { kv } from "./kv";
import type { Profile } from "./program/types";

const PLAN_IDS: string[] = ["start", "build", "pro", "race"];

export const PROFILE_KEY = "lyb.profile";
export const DONE_KEY = "lyb.done";
export const RESULTS_KEY = "lyb.results";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = kv.get(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  kv.set(key, JSON.stringify(value));
}

export function saveProfile(profile: Profile) {
  write(PROFILE_KEY, profile);
}

export function clearProfile() {
  kv.remove(PROFILE_KEY);
}

export function readProfile(): Profile | null {
  const p = read<(Omit<Profile, "plan"> & { plan: string }) | null>(PROFILE_KEY, null);
  if (!p || typeof p !== "object") return null;
  // La formule « Found » a été renommée « Build »
  const plan = p.plan === "found" ? "build" : p.plan;
  // Un profil illisible (formule inconnue, date absente) est ignoré plutôt que de bloquer l'affichage
  if (!PLAN_IDS.includes(plan) || !Array.isArray(p.days) || !/^\d{4}-\d{2}-\d{2}$/.test(String(p.startDate))) return null;
  return { ...p, plan } as Profile;
}

/** Profil + séances terminées, persistés via `kv` (navigateur, plus sauvegarde en ligne si branchée). `ready` passe à true après hydratation. */
export function useAthlete() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [done, setDone] = useState<Record<string, string>>({});
  // Temps de simulation saisis (id de séance → "mm:ss" ou "h:mm:ss")
  const [results, setResults] = useState<Record<string, string>>({});

  useEffect(() => {
    setProfile(readProfile());
    setDone(read<Record<string, string>>(DONE_KEY, {}));
    setResults(read<Record<string, string>>(RESULTS_KEY, {}));
    setReady(true);
  }, []);

  const toggleDone = useCallback((id: string) => {
    setDone((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = new Date().toISOString();
      write(DONE_KEY, next);
      return next;
    });
  }, []);

  const saveResult = useCallback((id: string, time: string) => {
    setResults((prev) => {
      const next = { ...prev };
      if (time) next[id] = time;
      else delete next[id];
      write(RESULTS_KEY, next);
      return next;
    });
  }, []);

  return { ready, profile, done, toggleDone, results, saveResult };
}
