import { createClient } from "@supabase/supabase-js";

// The CRM data and its accounts live in the owner's own Supabase project, not in Lovable Cloud.
// Both values are public (publishable key); access is enforced by that project's table policies.
export const CRM_SUPABASE_URL = "https://epllwqpsxbwdkqddstex.supabase.co";
export const CRM_SUPABASE_KEY = "sb_publishable_mZ6OuatXlnzAuB4E2ULA7w_GedZ4l-X";

export type CrmDatabase = {
  public: {
    Tables: {
      cars: {
        Row: {
          id: string;
          model: string;
          plate_number: string;
          daily_rate: number;
          status: string | null;
        };
        Insert: {
          id?: string;
          model: string;
          plate_number: string;
          daily_rate: number;
          status?: string | null;
        };
        Update: {
          id?: string;
          model?: string;
          plate_number?: string;
          daily_rate?: number;
          status?: string | null;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          car_id: string | null;
          client_name: string;
          client_phone: string;
          days: number;
          total_price: number;
          status: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          car_id?: string | null;
          client_name: string;
          client_phone: string;
          days: number;
          total_price: number;
          status?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          car_id?: string | null;
          client_name?: string;
          client_phone?: string;
          days?: number;
          total_price?: number;
          status?: string | null;
          created_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_crm_admin: { Args: never; Returns: boolean };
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
  // Keyed by project, so a session saved for a previous project is never reused.
  auth: { storageKey: `autoflow-crm-auth-${new URL(CRM_SUPABASE_URL).hostname.split(".")[0] ?? "default"}` },
});
