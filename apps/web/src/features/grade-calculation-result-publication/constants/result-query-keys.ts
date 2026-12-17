import type { ResultFilters, ResultPaginationParams } from "../types/result.types";

import type { ResultActorScope } from "../utils/result-permissions";

const scope = (actor: ResultActorScope) => ["module-10", actor.id, actor.role] as const;
const lists = (actor: ResultActorScope) => [...scope(actor), "lists"] as const;
const studentLists = (actor: ResultActorScope) => [...scope(actor), "student-lists"] as const;
const history = (actor: ResultActorScope, id: string) => [...scope(actor), "history", id] as const;

export const resultKeys = {
  lists,
  list: (actor: ResultActorScope, filters: ResultFilters) => [...lists(actor), filters] as const,
  cycles: (actor: ResultActorScope, academicCycleId?: string) =>
    [...scope(actor), "cycles", academicCycleId ?? null] as const,
  studentLists,
  studentList: (actor: ResultActorScope, params: ResultPaginationParams) =>
    [...studentLists(actor), params] as const,
  detail: (actor: ResultActorScope, id: string) => [...scope(actor), "detail", id] as const,
  history,
  historyPage: (actor: ResultActorScope, id: string, params: ResultPaginationParams) =>
    [...history(actor, id), params] as const,
};
