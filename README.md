# koto

## Local development

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run build` to check the production build.

## Deploy to Vercel

Import this repository into Vercel and keep the default Next.js settings.

## Account setup

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in
`.env.local` and in the deployment environment. The configured project must have the
`public.learning_setup` table before signing in. If sign-in leads to
“Koto couldn’t load” and the server reports `PGRST205`, check that the app
is pointed at the project where the table was created.

Enable email and password authentication, new-user signups, and email
confirmation in Supabase. The local stack uses the
[link confirmation template](supabase/templates/confirmation.html).

For hosted Supabase, set `KOTO_SITE_URL` to the deployed app's origin. In
**Authentication → URL Configuration**, set the Site URL and allow the
app's `/auth/confirm?next=*` redirect on that origin. In **Email Templates →
Confirm signup**, set the subject to **Confirm your email for Koto** and
use the checked-in template. Deploy the confirmation route alongside the
template change. Supabase's default confirmation template uses a different
flow and will not reach Koto's confirmation screen.

Configure an SMTP sender and verify delivery, resend, expired links, and
password sign-in using a fresh signup. With the local Supabase stack, open
the confirmation email in Mailpit. Accounts created through the former
passwordless flow may need a password set through Supabase account recovery.

Learning setup follows the account. Saved vocabulary and review history stay
in the current browser, scoped to the signed-in account.
