# The account flow on Better Auth and Stripe

It replaces the pretend backend. Tried with Better Auth 1.7, Stripe 23, Next.js 16 and Node 24.

1. `npx shadcn@latest add https://anwyn.surajpathak.com/r/connect-account.json` brings the pages, these files and the
   packages. The three routes go to `app/api`. Then `npm i -D tsx`.
2. Replace what's in `account/api.ts` with `export { api } from "@/connectors/account/api";`.
3. Delete `demo.ts`, `demo-panel.tsx` and the `pay` page, and take the panel out of the pages' `layout.tsx`.
4. Put these in `.env.local`:

   | Name                                         | What for                                                                                         |
   | -------------------------------------------- | ------------------------------------------------------------------------------------------------ |
   | `BETTER_AUTH_SECRET`                         | A long random text: `openssl rand -base64 32`                                                    |
   | `BETTER_AUTH_URL`                            | Your site's address, such as `http://localhost:3000`                                             |
   | `RESEND_API_KEY`, `EMAIL_FROM`               | Sending email. Without them, codes are written to the terminal while you develop                 |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`   | Signing in with Google, if you want it                                                           |
   | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Payments                                                                                         |
   | `STRIPE_PRICE_SOLO_MONTH` and so on          | A price for each plan (`SOLO`, `TEAM`, `STUDIO`) and `MONTH` or `YEAR`. Match `account/plans.ts` |

5. Make the tables: `npx tsx --env-file=.env.local connectors/account/migrate.ts`.
6. In Stripe, turn on the customer portal, and send the `customer.subscription.*` events to `/api/stripe`.

The database is a file, `account.db`. For Postgres or another, change the `database` line in `auth.ts`.
