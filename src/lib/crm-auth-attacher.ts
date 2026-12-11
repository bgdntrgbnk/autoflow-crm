import { createMiddleware } from "@tanstack/react-start";

import { crmDb } from "./crm-db";

// Registered in src/start.ts: sends the CRM session token with every server function call.
export const attachCrmAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await crmDb.auth.getSession();
  const token = data.session?.access_token;
  return next(token ? { headers: { Authorization: `Bearer ${token}` } } : {});
});
