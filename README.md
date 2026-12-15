# AutoFlow CRM

Міні-CRM для компанії з прокату авто. Дозволяє керувати автопарком, бронюваннями та переглядати аналітику — все на одному екрані.

![AutoFlow CRM dashboard](https://raw.githubusercontent.com/placeholder/autoflow-crm/main/public/preview.png)

## Стек

| Шар | Технологія |
|-----|-----------|
| Фреймворк | [TanStack Start](https://tanstack.com/start) (React 19, SSR) |
| Роутинг | [TanStack Router](https://tanstack.com/router) з file-based routing |
| Сервер стану | [TanStack Query](https://tanstack.com/query) |
| База даних | [Supabase](https://supabase.com) (PostgreSQL + Auth + RLS) |
| Стилі | [Tailwind CSS v4](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com) |
| Валідація | [Zod](https://zod.dev) |
| Тести | [Vitest](https://vitest.dev) |
| AI-звіти | [n8n](https://n8n.io) webhook → LLM → Markdown |

## Функціонал

- **Автопарк** — картки авто з кольоровими статусами (доступне / в оренді / на ТО), зміна статусу в один клік
- **Бронювання** — діалог з вибором авто, автоматичним підрахунком суми і захистом від паралельного бронювання (optimistic locking)
- **KPI-панель** — загальна кількість авто, доступні, активні броні, виручка
- **Таблиця бронювань** — список усіх броней з фільтром по статусу
- **AI-аналітик** — звіт по поточних даних через n8n + LLM, рендер Markdown
- **Авторизація** — Supabase Auth + RLS, роль `admin` через `is_crm_admin()`, захист server functions middleware

## Архітектурні рішення

- Server functions (`createServerFn`) перевіряють JWT і роль адміна на сервері — клієнт не може обійти
- При бронюванні спочатку блокується рядок авто (`FOR UPDATE` через атомарну RPC `create_booking`), щоб два запити одночасно не забронювали одне авто
- Webhook n8n не може скасувати вже збережене бронювання — помилка ловиться окремо і показується як `toast.warning`

## Локальний запуск

Потрібен [Bun](https://bun.sh/) або Node.js ≥ 18.

```sh
git clone <url>
cd autoflow-crm
cp .env.example .env   # заповни змінні (див. нижче)
bun install
bun dev
```

### Змінні середовища

```env
# Supabase проект з CRM даними
CRM_SUPABASE_URL=https://xxxx.supabase.co
CRM_SUPABASE_KEY=sb_publishable_...

# n8n webhook для сповіщень про нові броні (необов'язково)
N8N_BOOKING_WEBHOOK=https://your-n8n.cloud/webhook/...

# n8n webhook для генерації AI-звіту (необов'язково)
N8N_REPORT_WEBHOOK=https://your-n8n.cloud/webhook/...
```

### База даних

SQL-міграція знаходиться в `supabase/migrations/0000_create_autoflow_crm.sql`. Запусти її у своєму Supabase проекті через SQL Editor.

Перший акаунт, який реєструється, автоматично отримує роль `admin`.

## Тести

```sh
bun test
```

Покриті юніт-тестами: логіка розрахунку вартості броні, обчислення KPI, парсер відповіді n8n, базовий роутинг.
