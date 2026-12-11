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
  available: "bg-success/10 text-success",
  rented: "bg-info/10 text-info",
  maintenance: "bg-warning/10 text-warning",
};

const STATUS_ACTIONS: Record<CarStatus, ReadonlyArray<{ label: string; to: CarStatus }>> = {
  available: [{ label: "На ТО", to: "maintenance" }],
  rented: [{ label: "Завершити оренду", to: "available" }],
  maintenance: [{ label: "Повернути з ТО", to: "available" }],
};

function StatusBadge({ status }: { status: CarStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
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
      const { error } = await crmDb.from("cars").update({ status: input.status }).eq("id", input.id);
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

  return (
    <section aria-labelledby="fleet-title" className="rounded-xl border bg-card shadow-card">
      <div className="flex items-baseline justify-between gap-3 border-b px-5 py-4">
        <h2 id="fleet-title" className="text-base font-semibold tracking-tight">
          Автопарк
        </h2>
        <p className="text-xs text-muted-foreground">{cars.length} авто</p>
      </div>

      {cars.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">
          В автопарку ще немає авто.
        </p>
      ) : (
        <>
          <table className="hidden w-full text-sm md:table">
            <thead>
              <tr className="border-b text-left text-xs font-medium text-muted-foreground">
                <th className="px-5 py-2.5 font-medium">Модель</th>
                <th className="px-5 py-2.5 font-medium">Держномер</th>
                <th className="px-5 py-2.5 font-medium">Ціна / день</th>
                <th className="px-5 py-2.5 font-medium">Статус</th>
                <th className="px-5 py-2.5 text-right font-medium">Дія</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {cars.map((car) => (
                <tr key={car.id} className="transition-colors hover:bg-muted/40">
                  <td className="px-5 py-3 font-medium">{car.model}</td>
                  <td className="px-5 py-3 font-mono text-xs text-muted-foreground">
                    {car.plate_number}
                  </td>
                  <td className="px-5 py-3 tabular-nums">{formatUsd(car.daily_rate)}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={toCarStatus(car.status)} />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      <CarActions car={car} busy={changeStatus.isPending} onChange={onChange} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y md:hidden">
            {cars.map((car) => (
              <li key={car.id} className="px-5 py-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{car.model}</p>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {car.plate_number} · {formatUsd(car.daily_rate)}/день
                    </p>
                  </div>
                  <StatusBadge status={toCarStatus(car.status)} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <CarActions car={car} busy={changeStatus.isPending} onChange={onChange} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
