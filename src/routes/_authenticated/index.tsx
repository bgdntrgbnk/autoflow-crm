import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  type ErrorComponentProps,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { CarFront, LogOut, ShieldAlert } from "lucide-react";

import { AiAnalyst } from "@/components/crm/ai-analyst";
import { BookingDialog } from "@/components/crm/booking-dialog";
import { Fleet } from "@/components/crm/fleet";
import { KpiCards } from "@/components/crm/kpi-cards";
import { Button } from "@/components/ui/button";
import { accessQuery, bookingsQuery, carsQuery, computeKpis } from "@/lib/crm";
import { crmDb } from "@/lib/crm-db";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "AutoFlow CRM — автопарк і бронювання" },
      {
        name: "description",
        content: "Автопарк, бронювання, виручка та AI-звіти для компанії з прокату авто.",
      },
      { property: "og:title", content: "AutoFlow CRM — автопарк і бронювання" },
      {
        property: "og:description",
        content: "Автопарк, бронювання, виручка та AI-звіти для компанії з прокату авто.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    const isAdmin = await context.queryClient.ensureQueryData(accessQuery);
    if (!isAdmin) return;
    await Promise.all([
      context.queryClient.ensureQueryData(carsQuery),
      context.queryClient.ensureQueryData(bookingsQuery),
    ]);
  },
  component: Dashboard,
  errorComponent: DashboardError,
  notFoundComponent: DashboardNotFound,
});

function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await crmDb.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
}

function Header({ children }: { children?: React.ReactNode }) {
  const { user } = Route.useRouteContext();
  const signOut = useSignOut();
  return (
    <header className="sticky top-0 z-10 border-b bg-background/85 backdrop-blur-sm">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <CarFront className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">AutoFlow CRM</p>
            <p className="hidden truncate text-xs text-muted-foreground sm:block">{user.email}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {children}
          <Button type="button" variant="ghost" size="icon" aria-label="Вийти" onClick={signOut}>
            <LogOut aria-hidden="true" />
          </Button>
        </div>
      </div>
    </header>
  );
}

function Dashboard() {
  const { data: isAdmin } = useSuspenseQuery(accessQuery);
  return isAdmin ? <Crm /> : <NoAccess />;
}

function Crm() {
  const { data: cars } = useSuspenseQuery(carsQuery);
  const { data: bookings } = useSuspenseQuery(bookingsQuery);

  return (
    <div className="min-h-screen bg-background">
      <Header>
        <BookingDialog cars={cars} />
      </Header>
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="sr-only">AutoFlow CRM</h1>
        <KpiCards kpis={computeKpis(cars, bookings)} />
        <Fleet cars={cars} />
        <AiAnalyst cars={cars} bookings={bookings} />
      </main>
    </div>
  );
}

function NoAccess() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <ShieldAlert className="size-8 text-muted-foreground" aria-hidden="true" />
        <h1 className="mt-4 text-lg font-semibold tracking-tight">Немає доступу</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Цей акаунт ще не має доступу до таблиць CRM. Доступ відкриває власник бази у своєму
          проєкті Supabase.
        </p>
      </main>
    </div>
  );
}

function DashboardError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <h1 className="text-lg font-semibold tracking-tight">Не вдалося завантажити дані</h1>
      <p className="text-sm text-muted-foreground">Перевірте з'єднання і спробуйте ще раз.</p>
      <Button
        type="button"
        onClick={async () => {
          await router.invalidate();
          reset();
        }}
      >
        Спробувати ще раз
      </Button>
    </main>
  );
}

function DashboardNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <p className="text-sm text-muted-foreground">Сторінку не знайдено.</p>
    </main>
  );
}
