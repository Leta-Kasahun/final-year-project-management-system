import { EventEmitter } from "node:events";

export interface DomainEventMap {
  "group:member-added": {
    groupId: string;
    groupName: string;
    studentUserId: string;
  };
  "group:advisor-assigned": {
    groupId: string;
    groupName: string;
    advisorUserId: string;
  };
  "title:round-submitted": {
    groupId: string;
    roundId: string;
    roundNumber: number;
  };
  "title:round-decided": {
    groupId: string;
    roundId: string;
    decisionType: "APPROVED" | "REJECTED_ALL";
    approvedTitle?: string;
  };
  "proposal:submitted": {
    proposalId: string;
    groupId: string;
    isRevision?: boolean;
  };
  "proposal:reviewed": {
    proposalId: string;
    groupId: string | null;
    studentId: string;
    decision: "APPROVE" | "REQUEST_REVISION" | "REJECT";
  };
  "workspace:srs-submitted": {
    groupId: string;
    versionNumber: number;
  };
  "workspace:srs-reviewed": {
    groupId: string;
    status: "UNDER_REVIEW" | "APPROVED" | "REVISION_REQUESTED";
  };
  "task:assigned": {
    taskId: string;
    taskTitle: string;
    groupId: string;
    assigneeUserId: string;
  };
  "task:feedback-added": {
    taskId: string;
    taskTitle: string;
    groupId: string;
  };
  "defense:scheduled": {
    defenseId: string;
    groupId: string;
    examinerId: string | null;
    defenseDate: string | null;
  };
  "defense:completed": {
    defenseId: string;
    groupId: string;
  };
  "results:published": {
    groupId: string;
    studentUserIds: string[];
  };
}

export type DomainEventName = keyof DomainEventMap;

const emitter = new EventEmitter();
emitter.setMaxListeners(50);

/**
 * Emits a typed domain event asynchronously without blocking or failing the caller.
 */
export function emitDomainEvent<K extends DomainEventName>(
  event: K,
  payload: DomainEventMap[K],
): void {
  queueMicrotask(() => {
    try {
      emitter.emit(event, payload);
    } catch {
      // Listeners must never crash or affect the emitting module
    }
  });
}

/**
 * Subscribes a handler to a typed domain event with isolated error handling.
 */
export function onDomainEvent<K extends DomainEventName>(
  event: K,
  handler: (payload: DomainEventMap[K]) => Promise<void> | void,
): () => void {
  const wrapped = (payload: DomainEventMap[K]) => {
    Promise.resolve(handler(payload)).catch((error) => {
      console.error(`Domain event handler failed for "${event}":`, error);
    });
  };
  emitter.on(event, wrapped);
  return () => emitter.off(event, wrapped);
}
