import { queryOptions } from "@tanstack/react-query";

import { type CrmDatabase, crmDb } from "./crm-db";

export type Car = CrmDatabase["public"]["Tables"]["cars"]["Row"];
export type Booking = CrmDatabase["public"]["Tables"]["bookings"]["Row"];
export type CarStatus = "available" | "rented" | "maintenance";

export function toCarStatus(value: string | null): CarStatus {
  return value === "rented" || value === "maintenance" ? value : "available";
}

/** Booking price rule: number of days times the car's daily rate. */
export function bookingTotal(days: number, dailyRate: number): number {
  if (!Number.isFinite(days) || !Number.isFinite(dailyRate) || days < 1) return 0;
  return Math.round(Math.floor(days) * dailyRate * 100) / 100;
}

export function computeKpis(
  cars: ReadonlyArray<Pick<Car, "status">>,
  bookings: ReadonlyArray<Pick<Booking, "status" | "total_price">>,
) {
  return {
    totalCars: cars.length,
    availableCars: cars.filter((car) => car.status === "available").length,
    activeBookings: bookings.filter((booking) => booking.status === "active").length,
    revenue: bookings.reduce((sum, booking) => sum + booking.total_price, 0),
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
    // A missing function or permission counts as "no access": the page then explains what to do.
    const { data, error } = await crmDb.rpc("is_crm_admin");
    return !error && data === true;
  },
});

export const carsQuery = queryOptions({
  queryKey: ["cars"],
  queryFn: async () => {
    const { data, error } = await crmDb.from("cars").select("*").order("model");
    if (error) throw error;
    return data;
  },
});

export const bookingsQuery = queryOptions({
  queryKey: ["bookings"],
  queryFn: async () => {
    const { data, error } = await crmDb
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});
