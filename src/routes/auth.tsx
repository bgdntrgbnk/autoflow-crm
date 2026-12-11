import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { CarFront } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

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

type Provider = "google" | "lovable";

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [pending, setPending] = useState<Provider | null>(null);

  // Already signed in (or just returned from the provider): go to the CRM.
  useEffect(() => {
    let active = true;
    supabase.auth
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

  async function signIn(provider: Provider) {
    setPending(provider);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.error) {
        toast.error("Не вдалося увійти. Спробуйте ще раз.");
        return;
      }
      if (result.redirected) return;
      await navigate({ to: "/", replace: true });
    } finally {
      setPending(null);
    }
  }

  const buttonClass = "h-10 w-full justify-center gap-2.5 px-3 [&_svg]:size-[18px]";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 shadow-card">
        <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <CarFront className="size-5" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">AutoFlow CRM</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Увійдіть, щоб керувати автопарком і бронюваннями.
        </p>
        <div className="mt-6 grid gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={pending !== null}
            onClick={() => signIn("google")}
            className={`${buttonClass} border-google-border bg-google text-google-foreground shadow-none hover:bg-google hover:text-google-foreground`}
          >
            <GoogleLogo />
            Продовжити з Google
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending !== null}
            onClick={() => signIn("lovable")}
            className={`${buttonClass} shadow-none`}
          >
            <LovableMark />
            Продовжити з Lovable
          </Button>
        </div>
      </div>
    </main>
  );
}
