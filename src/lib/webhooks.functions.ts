import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireCrmAdmin } from "./crm-auth-middleware";
import { postBookingWebhook, requestFleetReport } from "./webhooks.server";

const bookingWebhookSchema = z.object({
  booking: z.object({
    id: z.string().uuid(),
    car_id: z.string().uuid(),
    client_name: z.string().min(1).max(200),
    client_phone: z.string().min(1).max(50),
    days: z.number().int().positive(),
    total_price: z.number().nonnegative(),
    status: z.string().max(30).nullable(),
    created_at: z.string().max(60).nullable(),
  }),
  car: z.object({
    model: z.string().max(200),
    plate_number: z.string().max(50),
    daily_rate: z.number().nonnegative(),
  }),
});

const row = z.record(z.string(), z.unknown());
const reportSchema = z.object({
  cars: z.array(row).max(2000),
  bookings: z.array(row).max(10000),
});

export const notifyBookingWebhook = createServerFn({ method: "POST" })
  .middleware([requireCrmAdmin])
  .inputValidator((data) => bookingWebhookSchema.parse(data))
  .handler(async ({ data }) => postBookingWebhook(data));

export const generateFleetReport = createServerFn({ method: "POST" })
  .middleware([requireCrmAdmin])
  .inputValidator((data) => reportSchema.parse(data))
  .handler(async ({ data }) => requestFleetReport(data));
