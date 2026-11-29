import { randomUUID } from "node:crypto";

export function ok<T>(data: T, init?: { status?: number }): Response {
  return Response.json(
    { data, meta: { requestId: randomUUID() } },
    { status: init?.status ?? 200 },
  );
}

export function fail(code: string, message: string, status: number, details?: unknown): Response {
  return Response.json(
    { error: { code, message, details: details ?? {} }, meta: { requestId: randomUUID() } },
    { status },
  );
}
