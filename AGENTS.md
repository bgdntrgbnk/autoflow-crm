<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## AutoFlow CRM

- Cars, bookings and accounts live in the owner's own Supabase project, reached through `crmDb`
  in `src/lib/crm-db.ts` (email + password sign-in there). The Lovable Cloud tables and
  `@/integrations/supabase/client` are not used for CRM data: do not read or write them.
- Column names follow the owner's schema (`plate_number`, `client_name`, `client_phone`,
  `total_price`); schema or policy changes there are SQL the owner runs, never a migration here.
- n8n webhooks are called only from server functions in `src/lib/webhooks.functions.ts`, with URLs
  in the `N8N_BOOKING_WEBHOOK` / `N8N_REPORT_WEBHOOK` secrets: browser calls fail on CORS and
  would expose unauthenticated webhook URLs.
- Server functions use `requireCrmAdmin` (`src/lib/crm-auth-middleware.ts`), which verifies the
  CRM project's token and its `is_crm_admin()` function; `attachCrmAuth` in `src/start.ts` sends it.
- A booking claims the car first (status update guarded by the current status), then inserts the
  booking and rolls the car back if the insert fails, so one car cannot be booked twice.
- The whole app sits under `src/routes/_authenticated/`; there is no `src/routes/index.tsx`.
