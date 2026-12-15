import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { bookingTotal, type Car, formatUsd, toCarStatus } from "@/lib/crm";
import { crmDb } from "@/lib/crm-db";
import { notifyBookingWebhook } from "@/lib/webhooks.functions";

const formSchema = z.object({
  carId: z.string().uuid("Оберіть авто"),
  name: z.string().trim().min(2, "Вкажіть ім'я клієнта").max(100, "Ім'я задовге"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,20}$/, "Вкажіть коректний телефон"),
  days: z
    .number({ message: "Вкажіть кількість днів" })
    .int("Кількість днів має бути цілим числом")
    .min(1, "Мінімум 1 день")
    .max(365, "Максимум 365 днів"),
});

export function BookingDialog({ cars }: { cars: Car[] }) {
  const queryClient = useQueryClient();
  const notify = useServerFn(notifyBookingWebhook);
  const [open, setOpen] = useState(false);
  const [carId, setCarId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [days, setDays] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const available = cars.filter((car) => toCarStatus(car.status) === "available");
  const selected = available.find((car) => car.id === carId);
  const total = selected ? bookingTotal(Number(days), selected.daily_rate) : 0;

  const reset = () => {
    setCarId("");
    setName("");
    setPhone("");
    setDays("1");
    setError(null);
  };

  const createBooking = useMutation({
    mutationFn: async (input: z.infer<typeof formSchema>) => {
      const car = available.find((item) => item.id === input.carId);
      if (!car) throw new Error("car is not available");

      // Claim the car first so two requests cannot book the same car simultaneously.
      const { data: claimed, error: claimError } = await crmDb
        .from("cars")
        .update({ status: "rented" })
        .eq("id", car.id)
        .eq("status", "available")
        .select("id");
      if (claimError) throw claimError;
      if (!claimed || claimed.length === 0) throw new Error("car is not available");

      const { data, error: insertError } = await crmDb
        .from("bookings")
        .insert({
          car_id: car.id,
          client_name: input.name,
          client_phone: input.phone,
          days: input.days,
          total_price: bookingTotal(input.days, car.daily_rate),
          status: "active",
        })
        .select()
        .single();

      if (insertError) {
        // Roll back the car status if the booking insert failed.
        await crmDb.from("cars").update({ status: "available" }).eq("id", car.id);
        throw insertError;
      }
      return { booking: data, car };
    },
    onSuccess: async ({ booking, car }) => {
      toast.success("Бронь створено", {
        description: `${booking.client_name} · ${formatUsd(booking.total_price)}`,
      });
      setOpen(false);
      reset();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["cars"] }),
        queryClient.invalidateQueries({ queryKey: ["bookings"] }),
      ]);

      // The booking is already saved — a webhook outage must not undo it.
      try {
        const result = await notify({
          data: {
            booking: {
              id: booking.id,
              car_id: booking.car_id,
              client_name: booking.client_name,
              client_phone: booking.client_phone,
              days: booking.days,
              total_price: booking.total_price,
              status: booking.status,
              created_at: booking.created_at,
            },
            car: {
              model: car.model,
              plate_number: car.plate_number,
              daily_rate: car.daily_rate,
            },
          },
        });
        if (!result.ok) {
          toast.warning("Бронь збережено, але сповіщення в n8n не надіслано", {
            description:
              result.reason === "not_configured"
                ? "Адресу вебхука не налаштовано."
                : "Вебхук зараз недоступний.",
          });
        }
      } catch {
        toast.warning("Бронь збережено, але сповіщення в n8n не надіслано", {
          description: "Вебхук зараз недоступний.",
        });
      }
    },
    onError: () => {
      toast.error("Не вдалося створити бронь", {
        description: "Можливо, це авто вже зайняте. Оновіть сторінку і спробуйте ще раз.",
      });
    },
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = formSchema.safeParse({ carId, name, phone, days: Number(days) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Перевірте дані форми");
      return;
    }
    setError(null);
    createBooking.mutate(parsed.data);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" className="rounded-full px-5 font-semibold shadow-glow">
          <Plus aria-hidden="true" />
          Нова бронь
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold">Нова бронь</DialogTitle>
          <DialogDescription>Оберіть вільне авто та вкажіть дані клієнта.</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="grid gap-4" noValidate>
          <div className="grid gap-1.5">
            <Label htmlFor="booking-car">Авто</Label>
            <Select value={carId} onValueChange={setCarId} disabled={available.length === 0}>
              <SelectTrigger id="booking-car">
                <SelectValue
                  placeholder={available.length === 0 ? "Немає вільних авто" : "Оберіть авто"}
                />
              </SelectTrigger>
              <SelectContent>
                {available.map((car) => (
                  <SelectItem key={car.id} value={car.id}>
                    {car.model} · {formatUsd(car.daily_rate)}/день
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="booking-name">Ім'я клієнта</Label>
            <Input
              id="booking-name"
              value={name}
              maxLength={100}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
            <div className="grid gap-1.5">
              <Label htmlFor="booking-phone">Телефон</Label>
              <Input
                id="booking-phone"
                type="tel"
                value={phone}
                maxLength={20}
                placeholder="+380 XX XXX XX XX"
                autoComplete="off"
                onChange={(event) => setPhone(event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="booking-days">Днів</Label>
              <Input
                id="booking-days"
                type="number"
                inputMode="numeric"
                min={1}
                max={365}
                step={1}
                value={days}
                onChange={(event) => setDays(event.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/10 px-4 py-3.5">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Сума</p>
              <p className="truncate text-xs text-muted-foreground">
                {selected
                  ? `${days || 0} дн. × ${formatUsd(selected.daily_rate)}`
                  : "Оберіть авто для розрахунку"}
              </p>
            </div>
            <p
              data-testid="booking-total"
              className="shrink-0 font-display text-2xl font-bold tracking-tight text-primary tabular-nums"
            >
              {formatUsd(total)}
            </p>
          </div>

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Скасувати
            </Button>
            <Button type="submit" className="font-semibold" disabled={createBooking.isPending}>
              {createBooking.isPending ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : null}
              Створити бронь
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
