import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export type WebhookResult = { ok: true } | { ok: false; reason: "not_configured" | "failed" };
export type ReportResult =
  | { ok: true; markdown: string }
  | { ok: false; reason: "not_configured" | "failed" | "empty" };

export async function isAdmin(client: SupabaseClient<Database>, userId: string): Promise<boolean> {
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  return !error && data === true;
}

const TEXT_KEYS = ["report", "output", "markdown", "text", "content", "message", "data", "result"];

/** n8n can answer with plain text, an object or a list of items; find the report text in any of them. */
export function findReportText(value: unknown, depth = 0): string | null {
  if (typeof value === "string") return value.trim() === "" ? null : value;
  if (depth > 4 || typeof value !== "object" || value === null) return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findReportText(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const entries = new Map(Object.entries(value));
  for (const key of TEXT_KEYS) {
    const found = findReportText(entries.get(key), depth + 1);
    if (found) return found;
  }
  return null;
}

export function parseReportBody(body: string): string | null {
  try {
    const parsed: unknown = JSON.parse(body);
    return findReportText(parsed);
  } catch {
    return body.trim() === "" ? null : body;
  }
}

async function postJson(url: string, payload: unknown, timeoutMs: number): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });
}

export async function postBookingWebhook(payload: unknown): Promise<WebhookResult> {
  const url = process.env["N8N_BOOKING_WEBHOOK"];
  if (!url) return { ok: false, reason: "not_configured" };
  try {
    const response = await postJson(url, payload, 10_000);
    if (!response.ok) {
      console.error(`Booking webhook failed [${response.status}]: ${await response.text()}`);
      return { ok: false, reason: "failed" };
    }
    return { ok: true };
  } catch (error) {
    console.error("Booking webhook unreachable", error);
    return { ok: false, reason: "failed" };
  }
}

export async function requestFleetReport(payload: unknown): Promise<ReportResult> {
  const url = process.env["N8N_REPORT_WEBHOOK"];
  if (!url) return { ok: false, reason: "not_configured" };
  try {
    const response = await postJson(url, payload, 90_000);
    const body = await response.text();
    if (!response.ok) {
      console.error(`Report webhook failed [${response.status}]: ${body}`);
      return { ok: false, reason: "failed" };
    }
    const markdown = parseReportBody(body);
    return markdown ? { ok: true, markdown } : { ok: false, reason: "empty" };
  } catch (error) {
    console.error("Report webhook unreachable", error);
    return { ok: false, reason: "failed" };
  }
}
