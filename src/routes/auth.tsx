import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CarFront, Loader2 } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { crmDb } from "@/lib/crm-db";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Вхід — AutoFlow CRM" },
      { name: "description", content: "Увійдіть, щоб керувати автопарком і бронюваннями." },
      { property: "og:title", content: "Вхід — AutoFlow CRM" },
      { property: "og:description", content: "Увійдіть, щоб керувати автопарком і бронюваннями." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const credentials = z.object({
  email: z.string().trim().email("Вкажіть коректний email").max(255),
  password: z.string().min(6, "Пароль має містити щонайменше 6 символів").max(72),
});

type Mode = "sign-in" | "sign-up";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Already signed in (or just returned from the confirmation email): go to the CRM.
  useEffect(() => {
    let active = true;
    crmDb.auth
      .getSession()
      .then(({ data }) => {
        if (active && data.session) return navigate({ to: "/", replace: true });
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [navigate]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const parsed = credentials.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Перевірте дані форми");
      return;
    }
    setPending(true);
    try {
      if (mode === "sign-in") {
        const { error: signInError } = await crmDb.auth.signInWithPassword(parsed.data);
        if (signInError) {
          setError(
            signInError.code === "email_not_confirmed"
              ? "Спершу підтвердьте email — лист уже у вашій пошті."
              : "Невірний email або пароль.",
          );
          return;
        }
      } else {
        const { data, error: signUpError } = await crmDb.auth.signUp({
          ...parsed.data,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (signUpError) {
          setError("Не вдалося створити акаунт. Можливо, він уже існує — спробуйте увійти.");
          return;
        }
        if (!data.session) {
          setNotice("Ми надіслали лист для підтвердження. Відкрийте його, а потім увійдіть.");
          setMode("sign-in");
          return;
        }
      }
      // A leftover session from the earlier sign-in method must not travel with server calls.
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      await navigate({ to: "/", replace: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="app-bg grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="hidden flex-col justify-between border-r p-12 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-glow">
            <CarFront className="size-5" aria-hidden="true" />
          </div>
          <p className="font-display text-base font-bold tracking-tight">AutoFlow CRM</p>
        </div>
        <div>
          <p className="font-display text-5xl leading-[1.1] font-bold tracking-tight text-balance xl:text-6xl">
            Кожне авто. Кожна бронь. <span className="text-primary">Одна панель.</span>
          </p>
          <p className="mt-6 max-w-md text-base text-muted-foreground">
            Статуси автопарку, нові бронювання та AI-звіти для вашого прокату.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold text-muted-foreground">
          <span className="rounded-full border px-3 py-1.5">Автопарк</span>
          <span className="rounded-full border px-3 py-1.5">Бронювання</span>
          <span className="rounded-full border px-3 py-1.5">AI-звіти</span>
        </div>
      </section>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm rounded-3xl border bg-card/80 p-8 shadow-card backdrop-blur-md">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-glow lg:hidden">
            <CarFront className="size-5" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold tracking-tight lg:mt-0">
            {mode === "sign-in" ? "З поверненням" : "Новий акаунт"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "sign-in"
              ? "Увійдіть, щоб керувати автопарком і бронюваннями."
              : "Створіть акаунт для роботи з CRM."}
          </p>

          <form onSubmit={onSubmit} className="mt-6 grid gap-4" noValidate>
            <div className="grid gap-1.5">
              <Label htmlFor="auth-email">Email</Label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                maxLength={255}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="auth-password">Пароль</Label>
              <Input
                id="auth-password"
                type="password"
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                value={password}
                maxLength={72}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p role="status" className="text-sm text-success">
                {notice}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={pending}
              className="h-11 w-full rounded-full font-semibold shadow-glow"
            >
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {mode === "sign-in" ? "Увійти" : "Створити акаунт"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {mode === "sign-in" ? "Ще немає акаунта?" : "Вже маєте акаунт?"}{" "}
            <button
              type="button"
              className="font-medium text-primary underline-offset-4 hover:underline"
              onClick={() => {
                setMode(mode === "sign-in" ? "sign-up" : "sign-in");
                setError(null);
                setNotice(null);
              }}
            >
              {mode === "sign-in" ? "Зареєструватися" : "Увійти"}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
