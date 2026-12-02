import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestAuditContext {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
  actorId?: number;
  actorEmail?: string;
  actorName?: string;
  actorRole?: string;
}

const requestContextStorage = new AsyncLocalStorage<RequestAuditContext>();

export function runWithRequestContext<T>(
  initial: RequestAuditContext,
  fn: () => T
): T {
  return requestContextStorage.run({ ...initial }, fn);
}

export function getRequestContext(): RequestAuditContext | undefined {
  return requestContextStorage.getStore();
}

export function setRequestContextActor(actor: {
  actorId?: number;
  actorEmail?: string;
  actorName?: string;
  actorRole?: string;
}): void {
  const store = requestContextStorage.getStore();
  if (!store) return;
  if (actor.actorId !== undefined) store.actorId = actor.actorId;
  if (actor.actorEmail !== undefined) store.actorEmail = actor.actorEmail;
  if (actor.actorName !== undefined) store.actorName = actor.actorName;
  if (actor.actorRole !== undefined) store.actorRole = actor.actorRole;
}
