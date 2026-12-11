import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { isAdmin, postBookingWebhook, requestFleetReport } from "./webhooks.server";

const bookingWebhookSchema = z.object({
  booking: z.object({
    id: z.string().uuid(),
    car_id: z.string().uuid(),
    customer_name: z.string().min(1).max(200),
    customer_phone: z.string().min(1).max(50),
    days: z.number().int().positive(),
    total_amount: z.number().nonnegative(),
    status: z.string().max(30),
    created_at: z.string().max(60),
  }),
  car: z.object({
    model: z.string().max(200),
    license_plate: z.string().max(50),
    daily_rate: z.number().nonnegative(),
  }),
});

const row = z.record(z.string(), z.unknown());
const reportSchema = z.object({
  cars: z.array(row).max(2000),
  bookings: z.array(row).max(10000),
});

export const notifyBookingWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => bookingWebhookSchema.parse(data))
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context.supabase, context.userId))) throw new Error("Forbidden");
    return postBookingWebhook(data);
  });

export const generateFleetReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => reportSchema.parse(data))
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context.supabase, context.userId))) throw new Error("Forbidden");
    return requestFleetReport(data);
  });
