"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const REFRESH_EVENT = "paperpilot:refresh";

/** Ask every mounted `useJson` hook to refetch (after a mutation, for example). */
export function broadcastRefresh() {
  window.dispatchEvent(new Event(REFRESH_EVENT));
}

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401) {
    // Session expired or signed out in another tab: back to sign-in, then return here.
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
  }
  if (!res.ok) throw new HttpError((body as { error?: string } | null)?.error ?? `Request failed (${res.status})`, res.status);
  return body as T;
}

/**
 * Minimal SWR-style hook: fetch on mount, optional polling (the interval can depend on
 * the latest data, e.g. poll fast only while documents are processing), and refetch on
 * window focus or a broadcast refresh.
 */
export function useJson<T>(url: string | null, opts?: { refreshMs?: (data: T | undefined) => number | null }) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const refreshMs = useRef(opts?.refreshMs);
  useEffect(() => {
    refreshMs.current = opts?.refreshMs;
  });

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const load = async () => {
      try {
        const json = await requestJson<T>(url, { cache: "no-store" });
        if (cancelled) return;
        setData(json);
        setError(null);
        const next = refreshMs.current?.(json);
        if (next) timer = setTimeout(load, next);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Something went wrong");
        timer = setTimeout(load, 5000);
      }
    };
    void load();

    const onRefresh = () => {
      clearTimeout(timer);
      void load();
    };
    window.addEventListener(REFRESH_EVENT, onRefresh);
    window.addEventListener("focus", onRefresh);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener(REFRESH_EVENT, onRefresh);
      window.removeEventListener("focus", onRefresh);
    };
  }, [url, tick]);

  return { data, error, loading: data === undefined && !error, refresh, setData };
}
