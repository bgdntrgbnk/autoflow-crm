// Values come from environment variables — never hard-code them here.
// Client (browser): Vite exposes only VITE_* variables via import.meta.env.
// Server (SSR / server functions): reads CRM_SUPABASE_* from process.env.
export const CRM_SUPABASE_URL: string = (() => {
  const v =
    import.meta.env?.["VITE_CRM_SUPABASE_URL"] ||
    (typeof process !== "undefined" && process.env["CRM_SUPABASE_URL"]);
  if (!v) throw new Error("Missing env variable: CRM_SUPABASE_URL");
  return v;
})();

export const CRM_SUPABASE_KEY: string = (() => {
  const v =
    import.meta.env?.["VITE_CRM_SUPABASE_KEY"] ||
    (typeof process !== "undefined" && process.env["CRM_SUPABASE_KEY"]);
  if (!v) throw new Error("Missing env variable: CRM_SUPABASE_KEY");
  return v;
})();

import { createClient } from "@supabase/supabase-js";

// Column names match the actual Supabase schema (verified against the live DB).
export type CrmDatabase = {
  public: {
    Tables: {
      cars: {
        Row: {
          id: string;
          model: string;
          plate_number: string;
          daily_rate: number;
          status: string;
        };
        Insert: {
          id?: string;
          model: string;
          plate_number: string;
          daily_rate: number;
          status?: string;
        };
        Update: {
          id?: string;
          model?: string;
          plate_number?: string;
          daily_rate?: number;
          status?: string;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          car_id: string;
          client_name: string;
          client_phone: string;
          days: number;
          total_price: number;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          car_id: string;
          client_name: string;
          client_phone: string;
          days: number;
          total_price: number;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          car_id?: string;
          client_name?: string;
          client_phone?: string;
          days?: number;
          total_price?: number;
          status?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_crm_admin: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

/** Publishable keys are opaque strings, not JWTs: send them as `apikey`, never as a bearer token. */
export function crmFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const headers = new Headers(input instanceof Request ? input.headers : undefined);
  if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  if (headers.get("Authorization") === `Bearer ${CRM_SUPABASE_KEY}`) headers.delete("Authorization");
  headers.set("apikey", CRM_SUPABASE_KEY);
  return fetch(input, { ...init, headers });
}

export const crmDb = createClient<CrmDatabase>(CRM_SUPABASE_URL, CRM_SUPABASE_KEY, {
  global: { fetch: crmFetch },
  auth: {
    storageKey: `autoflow-crm-auth-${new URL(CRM_SUPABASE_URL).hostname.split(".")[0] ?? "default"}`,
  },
});
