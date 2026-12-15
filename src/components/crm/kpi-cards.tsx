import { CalendarCheck, CarFront, DollarSign, type LucideIcon } from "lucide-react";

import { formatUsd } from "@/lib/crm";

type Kpis = { totalCars: number; availableCars: number; activeBookings: number; revenue: number };

function KpiCard(props: { icon: LucideIcon; label: string; value: string; hint: string }) {
  const Icon = props.icon;
  return (
    <div className="flex flex-col justify-between rounded-3xl border bg-card p-6 shadow-card transition-colors hover:border-primary/40">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{props.label}</p>
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </div>
      </div>
      <div className="mt-8">
        <p className="font-display text-4xl font-bold tracking-tight tabular-nums">{props.value}</p>
        <p className="mt-2 text-xs text-muted-foreground">{props.hint}</p>
      </div>
    </div>
  );
}

export function KpiCards({ kpis }: { kpis: Kpis }) {
  const busy = kpis.totalCars - kpis.availableCars;
  const load = kpis.totalCars > 0 ? Math.round((busy / kpis.totalCars) * 100) : 0;

  return (
    <section
      aria-label="Ключові показники"
      className="grid gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)]"
    >
      <div className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-glow">
        <CarFront
          className="pointer-events-none absolute -right-6 -bottom-10 size-44 opacity-10"
          aria-hidden="true"
        />
        <p className="text-sm font-semibold">Всього авто / Доступно зараз</p>
        <p className="mt-6 font-display text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
          {kpis.totalCars} <span className="opacity-40">/</span> {kpis.availableCars}
        </p>
        <div className="relative mt-6">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>Завантаження автопарку</span>
            <span className="tabular-nums">{load}%</span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-primary-foreground/15"
            role="progressbar"
            aria-label="Завантаження автопарку"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={load}
          >
            <div
              className="h-full rounded-full bg-primary-foreground"
              style={{ width: `${load}%` }}
            />
          </div>
        </div>
      </div>
      <KpiCard
        icon={CalendarCheck}
        label="Активні бронювання"
        value={String(kpis.activeBookings)}
        hint="Авто зараз в оренді"
      />
      <KpiCard
        icon={DollarSign}
        label="Загальна виручка"
        value={formatUsd(kpis.revenue)}
        hint="Сума всіх бронювань"
      />
    </section>
  );
}
