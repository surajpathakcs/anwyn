# The account flow on Better Auth and Stripe

It replaces the pretend backend. Tried with Better Auth 1.7, Stripe 23, Next.js 16 and Node 24.

1. `npx shadcn@latest add https://anwyn.surajpathak.com/r/connect-account.json` brings the pages, these files and the
   packages. The three routes go to `app/api`. Then `npm i -D tsx @types/node@24`.
2. Replace what's in `account/api.ts` with `export { api } from "@/connectors/account/api";`.
3. Delete the `pay` page, `account/pay.tsx` and the files in `account/` whose names begin with `demo`, and take the panel out of the pages' `layout.tsx`.
4. Put these in `.env.local`:

   | Name                                         | What for                                                                                         |
   | -------------------------------------------- | ------------------------------------------------------------------------------------------------ |
   | `BETTER_AUTH_SECRET`                         | A long random text: `openssl rand -base64 32`                                                    |
   | `BETTER_AUTH_URL`                            | Your site's address, such as `http://localhost:3000`                                             |
   | `RESEND_API_KEY`, `EMAIL_FROM`               | Sending email. Without them, codes are written to the terminal while you develop                 |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`   | Signing in with Google, if you want it                                                           |
   | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Payments                                                                                         |
   | `STRIPE_PRICE_SOLO_MONTH` and so on          | A price for each plan (`SOLO`, `TEAM`, `STUDIO`) and `MONTH` or `YEAR`. Match `account/plans.ts` |

   A live site stops with an error if `BETTER_AUTH_SECRET` or `BETTER_AUTH_URL` is missing.

5. Choose the ways in, in `account/base.ts`: `ways`. What's `false` there is off on the server too.
6. Make the tables: `npx tsx --env-file=.env.local connectors/account/migrate.ts`.
   Do it again if you turn on passkeys later, and whenever you take a newer version of these files.
7. In Stripe, turn on the customer portal, and send the `customer.subscription.*` events to `/api/stripe`.

The database is a file, `account.db`. For Postgres or another, change the `database` line in `auth.ts`.

## Passwords and addresses

- An account is made by a code or by Google, which prove the address. A password can be added after that, never before, so
  Better Auth's own sign-up with a password is shut.
- The rules in `guards.ts` run inside Better Auth, so they hold for requests that don't come from your pages.
- A first password, a new address, a passkey added or removed, and deleting the account need a sign-in from the last 15
  minutes: `freshAge`.
- A reset leaves passkeys alone, as they're the strongest way in. It lists them on its last page, and in the settings, so a
  passkey someone else added can be removed. Adding one also emails the person.
- A link to choose a password works once, for half an hour. Using it signs out every device and shuts earlier links.
- New passwords are checked against [Have I Been Pwned](https://haveibeenpwned.com/Passwords). Five characters of a
  scrambled form are sent there, never the password. If it can't be reached, the check is skipped. To do without it, take
  `isLeaked` out of `passwords.ts`.
- The emails ask people to write to you if a change wasn't theirs. Put your address in `wasIt`, in `passwords.ts`.
- Links are emailed after the page has its answer, with `after` from Next.js, so the time it takes doesn't show who has an account. If your host has no `after`, change `sendLater` in `email.ts`.

## Too many tries

- Each address gets ten codes, ten wrong codes and ten wrong passwords an hour, forty wrong codes a day, and five reset links
  an hour, wherever they're asked from. The numbers are in `guards.ts`.
- A browser that has signed in to an address before holds a signed cookie, and has a count of its own.
- What remains: a stranger can use up an address's tries for an hour. Someone on a browser they've never used then has to
  wait, or use Google or a passkey. A stranger can also ask for a code while someone is typing theirs. Only the newest code
  works, so they need to use that one.
- Better Auth also limits by network. It believes `x-forwarded-for` when that holds one address, so a server that anyone can
  reach directly can be told anything. Put yours behind a proxy that overwrites that header, or name the header your host
  sets in [`advanced.ipAddress.ipAddressHeaders`](https://www.better-auth.com/docs/concepts/rate-limit). If the header
  passes through several proxies, list yours in `trustedProxies`. Without an address it can trust, all visitors share one
  limit.

## Plans and payments

- Only an owner sees the card and the invoices, and only an owner can change them.
- A bigger plan is paid for at once. If the card fails, or the bank wants to ask the person first, the plan stays as it was:
  they can change the card, then try again. A smaller plan starts at once, and what's left over comes off the next bills.
  Stripe keeps it as the customer's balance and doesn't pay it back by itself.
- A company has one subscription. Opening a new payment page shuts the earlier one. Should two be paid all the same, the
  second is stopped, its price goes to the balance, and a line is written to your log.
- A trial has no subscription in Stripe, so it has no card and nothing to cancel. It ends by itself. Choosing a plan is paid
  for that day, and the days left of the trial aren't added.
- A plan can be overdue and ending at once. Stripe may still try the payment that failed until the plan ends, and
  [stops by itself](https://docs.stripe.com/billing/subscriptions/cancel) after that. The pages say so.
- A company has one owner or more. An owner can make someone else one. The only owner can't delete their account while
  others are in the company.
- Changes to one company wait for each other: a row in `rateLimit` holds the turn, and is given back however the change ends.
  Stripe gets ten seconds to answer, and is asked once more. Both are in `stripe.ts`.
- When a trial or a plan has ended, or a payment is missing, whoever is in the company stays and nobody new gets in. What
  else stops then is up to your product.
