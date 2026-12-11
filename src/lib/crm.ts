import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Car = Tables<"cars">;
export type Booking = Tables<"bookings">;
export type CarStatus = "available" | "rented" | "maintenance";

export function toCarStatus(value: string): CarStatus {
  return value === "rented" || value === "maintenance" ? value : "available";
}

/** Booking price rule: number of days times the car's daily rate. */
export function bookingTotal(days: number, dailyRate: number): number {
  if (!Number.isFinite(days) || !Number.isFinite(dailyRate) || days < 1) return 0;
  return Math.round(Math.floor(days) * dailyRate * 100) / 100;
}

export function computeKpis(
  cars: ReadonlyArray<Pick<Car, "status">>,
  bookings: ReadonlyArray<Pick<Booking, "status" | "total_amount">>,
) {
  return {
    totalCars: cars.length,
    availableCars: cars.filter((car) => car.status === "available").length,
    activeBookings: bookings.filter((booking) => booking.status === "active").length,
    revenue: bookings.reduce((sum, booking) => sum + booking.total_amount, 0),
  };
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatUsd(amount: number): string {
  return usd.format(amount);
}

export const accessQuery = queryOptions({
  queryKey: ["access"],
  queryFn: async () => {
    const { data, error } = await supabase.from("user_roles").select("role");
    if (error) throw error;
    return data.some((row) => row.role === "admin");
  },
});

export const carsQuery = queryOptions({
  queryKey: ["cars"],
  queryFn: async () => {
    const { data, error } = await supabase.from("cars").select("*").order("model");
    if (error) throw error;
    return data;
  },
});

export const bookingsQuery = queryOptions({
  queryKey: ["bookings"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});
