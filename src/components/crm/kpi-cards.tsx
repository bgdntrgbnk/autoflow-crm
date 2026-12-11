import { CalendarCheck, CarFront, DollarSign, type LucideIcon } from "lucide-react";

import { formatUsd } from "@/lib/crm";

type Kpis = { totalCars: number; availableCars: number; activeBookings: number; revenue: number };

function KpiCard(props: { icon: LucideIcon; label: string; value: string; hint: string }) {
  const Icon = props.icon;
  return (
    <div className="rounded-xl border bg-card p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{props.label}</p>
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{props.value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{props.hint}</p>
    </div>
  );
}

export function KpiCards({ kpis }: { kpis: Kpis }) {
  return (
    <section aria-label="Ключові показники" className="grid gap-4 sm:grid-cols-3">
      <KpiCard
        icon={CarFront}
        label="Всього авто / Доступно зараз"
        value={`${kpis.totalCars} / ${kpis.availableCars}`}
        hint="Автопарк і вільні для оренди"
      />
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
