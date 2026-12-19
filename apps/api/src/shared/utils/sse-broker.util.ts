import type { Response } from "express";

const HEARTBEAT_INTERVAL_MS = 25_000;

class SseBroker {
  private readonly connections = new Map<string, Set<Response>>();

  subscribe(userId: string, res: Response): () => void {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    let clients = this.connections.get(userId);
    if (!clients) {
      clients = new Set<Response>();
      this.connections.set(userId, clients);
    }
    clients.add(res);

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(": ping\n\n");
      }
    }, HEARTBEAT_INTERVAL_MS);

    const cleanup = () => {
      clearInterval(heartbeat);
      const userClients = this.connections.get(userId);
      if (userClients) {
        userClients.delete(res);
        if (userClients.size === 0) {
          this.connections.delete(userId);
        }
      }
    };

    res.on("close", cleanup);
    return cleanup;
  }

  emitToUser(userId: string, event: string, payload: unknown): void {
    const clients = this.connections.get(userId);
    if (!clients || clients.size === 0) return;

    const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of clients) {
      if (res.writableEnded) {
        clients.delete(res);
        continue;
      }
      try {
        res.write(frame);
      } catch {
        clients.delete(res);
      }
    }
    if (clients.size === 0) {
      this.connections.delete(userId);
    }
  }

  emitToUsers(
    userIds: readonly string[],
    event: string,
    buildPayload: (userId: string) => unknown,
  ): void {
    const uniqueIds = new Set(userIds);
    for (const userId of uniqueIds) {
      if (this.connections.has(userId)) {
        this.emitToUser(userId, event, buildPayload(userId));
      }
    }
  }

  getActiveConnectionCount(userId?: string): number {
    if (userId) {
      return this.connections.get(userId)?.size ?? 0;
    }
    let total = 0;
    for (const set of this.connections.values()) {
      total += set.size;
    }
    return total;
  }
}

export const sseBroker = new SseBroker();
