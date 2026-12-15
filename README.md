# AutoFlow CRM

Створи сучасний, чистий односторінковий веб-додаток (React + Vite + Tailwind CSS + Lucide Icons) — міні-CRM для компанії з прокату авто "AutoFlow CRM".

Підключення до БД:
Використай `@supabase/supabase-js`. URL і ANON_KEY бери з `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

Функціонал інтерфейсу:
1. Верхня панель KPI (3 картки):
   - Всього авто / Доступно зараз
   - Активні бронювання
   - Загальна виручка ($ сума всіх бронювань)

2. Блок "Автопарк" (таблиця або картки):
   - Відображає авто з таблиці `cars` (модель, держномер, ціна/день, кольоровий бейдж статусу: available, rented, maintenance).
   - Можливість швидко змінити статус авто (наприклад, повернути з ТО в available або завершити оренду).

3. Модальне вікно або бічна форма "Нова бронь":
   - Вибір доступного авто (тільки зі статусом `available`), ім'я клієнта, телефон, кількість днів.
   - Автоматичний підрахунок суми (`days * daily_rate`).
   - При сабміті:
     а) записує нову бронь у таблицю `bookings`;
     б) оновлює статус цього авто в `cars` на `rented`;
     в) відправляє POST-запит на вебхук `VITE_N8N_BOOKING_WEBHOOK` з даними броні (обгорни в try/catch, щоб навіть якщо вебхук тимчасово офлайн, бронь зберігалась в БД і показувалось toast-сповіщення).

4. Блок "AI-аналітик автопарку":
   - Кнопка "Згенерувати AI-звіт".
   - При кліку відправляє поточні масиви `cars` та `bookings` на POST-вебхук `VITE_N8N_REPORT_WEBHOOK`, показує стан завантаження і красиво рендерить отриманий Markdown-текст звіту.

Дизайн: світла тема, мінімалістичний SaaS-стиль (як Linear або Stripe), адаптив під мобілку, без зайвої води.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/90e94e3c-17f1-5796-a3f0-13edc722eaf9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
