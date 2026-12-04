import { get } from "./db.ts";
import type { AgentRow } from "./db.ts";

export function bearerAgent(req: Request) {
  const id = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  return get<AgentRow>("SELECT * FROM agents WHERE id = ?", id);
}

export function fail(e: unknown, status = 500) {
  if (status === 500) console.error(e);
  const error = (e instanceof Error ? e.message : String(e)).split("\n")[0].slice(0, 300);
  return Response.json({ error }, { status });
}
