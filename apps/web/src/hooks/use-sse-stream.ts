"use client";

import { useEffect, useRef } from "react";
import { appConfig } from "@/config";

export type SseEventHandlers = Record<string, (rawData: string) => void>;

interface UseSseStreamOptions {
  readonly path: string;
  readonly enabled: boolean;
  readonly events: SseEventHandlers;
  readonly onError?: () => void;
}

function buildSseUrl(path: string): string {
  const base = appConfig.apiUrl.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

/**
 * Reusable Server-Sent Events hook using HTTP-only cookie credentials.
 */
export function useSseStream({
  path,
  enabled,
  events,
  onError,
}: UseSseStreamOptions): void {
  const eventsRef = useRef<SseEventHandlers>(events);
  const onErrorRef = useRef(onError);
  const eventNamesKey = Object.keys(events).sort().join("|");

  useEffect(() => {
    eventsRef.current = events;
    onErrorRef.current = onError;
  });

  useEffect(() => {
    if (!enabled || typeof EventSource === "undefined") {
      return undefined;
    }

    const eventNames = eventNamesKey ? eventNamesKey.split("|") : [];
    const source = new EventSource(buildSseUrl(path), { withCredentials: true });
    const listeners = new Map<string, (event: MessageEvent<string>) => void>();

    for (const name of eventNames) {
      const handler = (event: MessageEvent<string>) => {
        eventsRef.current[name]?.(event.data);
      };
      listeners.set(name, handler);
      source.addEventListener(name, handler as EventListener);
    }

    if (onErrorRef.current) {
      source.onerror = () => {
        onErrorRef.current?.();
      };
    }

    return () => {
      for (const [name, handler] of listeners) {
        source.removeEventListener(name, handler as EventListener);
      }
      source.close();
    };
  }, [enabled, path, eventNamesKey]);
}
