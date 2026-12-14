"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/members/authContext";
import { TrackerError, writeTracker, type TrackerWrite } from "@/lib/members/tracker";

const REFRESH_MS = 15_000;

// `load` must keep its identity between renders. `paused` is for while a form
// is open: the row's version has to stay the one the person is looking at, or
// the sheet can't tell their edit is out of date.
export function useSheetFeed<T>(load: () => Promise<T>, paused: boolean) {
  const { authRole, loading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<TrackerError | null>(null);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  const turn = useRef(0);
  const waiting = useRef(false);
  const allowed = !loading && (authRole === "owner" || authRole === "admin");

  useEffect(() => {
    if (!loading && !allowed) router.replace("/members/me");
  }, [allowed, loading, router]);

  // Only the newest request counts, so a slow background check can't put back
  // what a save has just replaced.
  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    waiting.current = true;
    try {
      const loaded = await load();
      if (mine !== turn.current) return;
      setData(loaded);
      setLoadedAt(new Date());
      setError(null);
    } catch (caught) {
      if (mine === turn.current) setError(caught instanceof TrackerError ? caught : new TrackerError("failed"));
    } finally {
      if (mine === turn.current) waiting.current = false;
    }
  }, [load]);

  useEffect(() => {
    if (allowed) void refresh();
  }, [allowed, refresh]);

  useEffect(() => {
    if (!allowed || paused) return;
    const check = () => {
      if (document.visibilityState === "visible" && !waiting.current) void refresh();
    };
    const timer = setInterval(check, REFRESH_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [allowed, paused, refresh]);

  // A refused edit still reloads, so whoever gets "someone changed this" is
  // looking at the version that beat them.
  const save = useCallback(async (write: TrackerWrite) => {
    try {
      await writeTracker(write);
    } finally {
      await refresh();
    }
  }, [refresh]);

  return { allowed, data, error, loadedAt, refresh, save };
}
