import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { type Car, type CarStatus, formatUsd, toCarStatus } from "@/lib/crm";
import { crmDb } from "@/lib/crm-db";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<CarStatus, string> = {
  available: "Доступне",
  rented: "В оренді",
  maintenance: "На ТО",
};

const STATUS_CLASS: Record<CarStatus, string> = {
  available: "bg-success/12 text-success",
  rented: "bg-info/12 text-info",
  maintenance: "bg-warning/12 text-warning",
};

const STATUS_BAR: Record<CarStatus, string> = {
  available: "bg-success",
  rented: "bg-info",
  maintenance: "bg-warning",
};

const STATUS_ORDER: ReadonlyArray<CarStatus> = ["available", "rented", "maintenance"];

function Plate({ value }: { value: string }) {
  return (
    <span className="inline-flex items-stretch overflow-hidden rounded-md bg-plate font-mono text-sm font-bold text-plate-foreground">
      <span
        className="flex items-center bg-plate-band px-1.5 text-[0.6rem] text-plate"
        aria-hidden="true"
      >
        UA
      </span>
      <span className="px-2.5 py-1 tracking-wider">{value}</span>
    </span>
  );
}

const STATUS_ACTIONS: Record<CarStatus, ReadonlyArray<{ label: string; to: CarStatus }>> = {
  available: [{ label: "На ТО", to: "maintenance" }],
  rented: [{ label: "Завершити оренду", to: "available" }],
  maintenance: [{ label: "Повернути з ТО", to: "available" }],
};

function StatusBadge({ status }: { status: CarStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        STATUS_CLASS[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}

function CarActions(props: {
  car: Car;
  busy: boolean;
  onChange: (car: Car, status: CarStatus) => void;
}) {
  return (
    <>
      {STATUS_ACTIONS[toCarStatus(props.car.status)].map((action) => (
        <Button
          key={action.to}
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full bg-transparent"
          disabled={props.busy}
          onClick={() => props.onChange(props.car, action.to)}
        >
          {action.label}
        </Button>
      ))}
    </>
  );
}

export function Fleet({ cars }: { cars: Car[] }) {
  const queryClient = useQueryClient();
  const changeStatus = useMutation({
    mutationFn: async (input: { id: string; from: CarStatus; status: CarStatus }) => {
      const { error } = await crmDb
        .from("cars")
        .update({ status: input.status })
        .eq("id", input.id);
      if (error) throw error;
      // A returned car closes its active bookings.
      if (input.from === "rented") {
        const { error: bookingError } = await crmDb
          .from("bookings")
          .update({ status: "completed" })
          .eq("car_id", input.id)
          .eq("status", "active");
        if (bookingError) throw bookingError;
      }
      return input.status;
    },
    onSuccess: async (status) => {
      toast.success(`Статус змінено: ${STATUS_LABEL[status]}`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["cars"] }),
        queryClient.invalidateQueries({ queryKey: ["bookings"] }),
      ]);
    },
    onError: () => toast.error("Не вдалося змінити статус авто"),
  });
  const onChange = (car: Car, status: CarStatus) =>
    changeStatus.mutate({ id: car.id, from: toCarStatus(car.status), status });

  const counts = STATUS_ORDER.map((status) => ({
    status,
    count: cars.filter((car) => toCarStatus(car.status) === status).length,
  }));

  return (
    <section aria-labelledby="fleet-title" className="rounded-3xl border bg-card/70 shadow-card">
      <div className="grid gap-4 border-b px-5 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:px-6">
        <div className="min-w-0">
          <h2 id="fleet-title" className="font-display text-base font-bold tracking-tight">
            Автопарк
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{cars.length} авто</p>
        </div>
        {cars.length > 0 ? (
          <div className="grid gap-2 sm:w-72">
            <div className="flex h-1.5 gap-1 overflow-hidden rounded-full" aria-hidden="true">
              {counts.map(({ status, count }) =>
                count > 0 ? (
                  <span
                    key={status}
                    className={cn("rounded-full", STATUS_BAR[status])}
                    style={{ flexGrow: count }}
                  />
                ) : null,
              )}
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {counts.map(({ status, count }) => (
                <li key={status} className="flex items-center gap-1.5">
                  <span
                    className={cn("size-1.5 rounded-full", STATUS_BAR[status])}
                    aria-hidden="true"
                  />
                  {STATUS_LABEL[status]}
                  <span className="font-semibold text-foreground tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {cars.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-muted-foreground">
          В автопарку ще немає авто.
        </p>
      ) : (
        <ul className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
          {cars.map((car) => (
            <li
              key={car.id}
              className="flex flex-col rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40"
            >
              <div className="flex items-start justify-between gap-3">
                <StatusBadge status={toCarStatus(car.status)} />
                <p className="text-right text-xs text-muted-foreground">
                  <span className="font-display text-lg font-bold text-foreground tabular-nums">
                    {formatUsd(car.daily_rate)}
                  </span>
                  <br />
                  за день
                </p>
              </div>
              <p className="mt-4 truncate text-lg font-semibold tracking-tight">{car.model}</p>
              <div className="mt-2">
                <Plate value={car.plate_number} />
              </div>
              <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
                <CarActions car={car} busy={changeStatus.isPending} onChange={onChange} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
