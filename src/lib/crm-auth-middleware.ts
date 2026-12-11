import { createClient } from "@supabase/supabase-js";
import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { CRM_SUPABASE_KEY, CRM_SUPABASE_URL, type CrmDatabase, crmFetch } from "./crm-db";

/** Server functions run only for a signed-in CRM account that the CRM project marks as admin. */
export const requireCrmAdmin = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const header = getRequest().headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (token.split(".").length !== 3) throw new Error("Unauthorized");

  const client = createClient<CrmDatabase>(CRM_SUPABASE_URL, CRM_SUPABASE_KEY, {
    global: { fetch: crmFetch, headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await client.auth.getUser(token);
  if (userError || !userData.user) throw new Error("Unauthorized");

  const { data: isAdmin, error: roleError } = await client.rpc("is_crm_admin");
  if (roleError || isAdmin !== true) throw new Error("Forbidden");

  return next({ context: { userId: userData.user.id } });
});
