import { describe, expect, it } from "vitest";

import { bookingTotal, computeKpis } from "@/lib/crm";
import { parseReportBody } from "@/lib/webhooks.server";

describe("booking total", () => {
  it("is days times the daily rate", () => {
    expect(bookingTotal(3, 65)).toBe(195);
    expect(bookingTotal(7, 49.99)).toBe(349.93);
  });

  it("is zero without a valid number of days", () => {
    expect(bookingTotal(0, 65)).toBe(0);
    expect(bookingTotal(Number.NaN, 65)).toBe(0);
  });
});

describe("KPIs", () => {
  it("counts available cars, active bookings and revenue of all bookings", () => {
    const kpis = computeKpis(
      [{ status: "available" }, { status: "rented" }, { status: "maintenance" }],
      [
        { status: "active", total_amount: 195 },
        { status: "completed", total_amount: 100 },
      ],
    );
    expect(kpis).toEqual({ totalCars: 3, availableCars: 1, activeBookings: 1, revenue: 295 });
  });
});

describe("report body", () => {
  it("reads plain text, objects and n8n item lists", () => {
    expect(parseReportBody("# Звіт")).toBe("# Звіт");
    expect(parseReportBody('{"report":"# A"}')).toBe("# A");
    expect(parseReportBody('[{"output":"# B"}]')).toBe("# B");
    expect(parseReportBody("{}")).toBeNull();
  });
});
