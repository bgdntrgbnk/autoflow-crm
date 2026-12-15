import { CalendarCheck, CalendarX2 } from "lucide-react";
import { useState } from "react";

import { type Booking, type Car, formatUsd } from "@/lib/crm";
import { cn } from "@/lib/utils";

type BookingStatus = "active" | "completed";

const STATUS_LABEL: Record<BookingStatus, string> = {
  active: "Активна",
  completed: "Завершена",
};

const STATUS_CLASS: Record<BookingStatus, string> = {
  active: "bg-info/12 text-info",
  completed: "bg-muted text-muted-foreground",
};

function toBookingStatus(value: string | null | undefined): BookingStatus {
  return value === "completed" ? "completed" : "active";
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        STATUS_CLASS[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}

type FilterValue = "all" | BookingStatus;

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "Всі" },
  { value: "active", label: "Активні" },
  { value: "completed", label: "Завершені" },
];

export function BookingsTable({
  bookings,
  cars,
}: {
  bookings: Booking[];
  cars: Car[];
}) {
  const [filter, setFilter] = useState<FilterValue>("all");

  const carsById = new Map(cars.map((car) => [car.id, car]));

  const filtered =
    filter === "all" ? bookings : bookings.filter((b) => toBookingStatus(b.status) === filter);

  return (
    <section aria-labelledby="bookings-title" className="rounded-3xl border bg-card/70 shadow-card">
      <div className="grid gap-4 border-b px-5 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6">
        <div className="min-w-0">
          <h2 id="bookings-title" className="font-display text-base font-bold tracking-tight">
            Бронювання
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{bookings.length} всього</p>
        </div>

        <div
          role="group"
          aria-label="Фільтр бронювань"
          className="flex gap-1 rounded-xl border bg-muted/50 p-1"
        >
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                filter === value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
              aria-pressed={filter === value}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-5 py-14 text-center">
          <CalendarX2 className="size-7 text-muted-foreground/50" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            {filter === "all" ? "Бронювань ще немає." : "Немає бронювань із цим статусом."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-5 py-3 font-medium sm:px-6">Клієнт</th>
                <th className="hidden px-3 py-3 font-medium sm:table-cell">Авто</th>
                <th className="px-3 py-3 font-medium text-right">Сума</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">Дата</th>
                <th className="px-3 py-3 pr-5 font-medium sm:pr-6">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((booking) => {
                const car = carsById.get(booking.car_id);
                const status = toBookingStatus(booking.status);
                return (
                  <tr
                    key={booking.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-5 py-3.5 sm:px-6">
                      <p className="font-medium leading-tight">{booking.client_name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {booking.client_phone}
                      </p>
                    </td>
                    <td className="hidden px-3 py-3.5 sm:table-cell">
                      {car ? (
                        <div>
                          <p className="font-medium leading-tight">{car.model}</p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                            {car.plate_number}
                          </p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <p className="font-semibold tabular-nums">{formatUsd(booking.total_price)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {booking.days} дн.
                      </p>
                    </td>
                    <td className="hidden px-3 py-3.5 text-muted-foreground md:table-cell">
                      <div className="flex items-center gap-1.5">
                        <CalendarCheck className="size-3.5 shrink-0" aria-hidden="true" />
                        {formatDate(booking.created_at)}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 pr-5 sm:pr-6">
                      <StatusBadge status={status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
