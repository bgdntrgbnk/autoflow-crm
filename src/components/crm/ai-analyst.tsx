import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Booking, Car } from "@/lib/crm";
import { generateFleetReport } from "@/lib/webhooks.functions";

const FAILURE_TEXT = {
  not_configured: "Адресу вебхука для AI-звіту не налаштовано.",
  failed: "Сервіс звітів зараз недоступний. Спробуйте ще раз пізніше.",
  empty: "Сервіс відповів без тексту звіту.",
} as const;

export function AiAnalyst({ cars, bookings }: { cars: Car[]; bookings: Booking[] }) {
  const generate = useServerFn(generateFleetReport);
  const report = useMutation({
    mutationFn: () => generate({ data: { cars, bookings } }),
    onSuccess: (result) => {
      if (!result.ok)
        toast.error("Звіт не згенеровано", { description: FAILURE_TEXT[result.reason] });
    },
    onError: () => toast.error("Звіт не згенеровано", { description: FAILURE_TEXT.failed }),
  });
  const result = report.data;

  return (
    <section
      aria-labelledby="analyst-title"
      className="overflow-hidden rounded-3xl border border-primary/25 bg-linear-to-br from-primary/12 via-card to-card shadow-card"
    >
      <div className="grid grid-cols-1 items-center gap-4 border-b px-5 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-6">
        <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="analyst-title" className="font-display text-base font-bold tracking-tight">
              AI-аналітик автопарку
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Звіт за поточними даними автопарку та бронювань.
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="lg"
          className="rounded-full px-6 font-semibold shadow-glow"
          onClick={() => report.mutate()}
          disabled={report.isPending}
        >
          {report.isPending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles aria-hidden="true" />
          )}
          {report.isPending ? "Генеруємо звіт…" : "Згенерувати AI-звіт"}
        </Button>
      </div>

      <div className="px-5 py-6 sm:px-6" aria-live="polite">
        {report.isPending ? (
          <div className="grid gap-3" role="status" aria-label="Звіт генерується">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : result?.ok ? (
          <article className="report-prose" data-testid="ai-report">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.markdown}</ReactMarkdown>
          </article>
        ) : result ? (
          <p className="text-sm text-destructive">{FAILURE_TEXT[result.reason]}</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Натисніть «Згенерувати AI-звіт», щоб отримати аналіз завантаження та виручки.
          </p>
        )}
      </div>
    </section>
  );
}
