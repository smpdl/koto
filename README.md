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
confirmation in Supabase. The local Supabase stack uses the
[code-only confirmation template](supabase/templates/confirmation.html).
For hosted Supabase, open **Authentication → Email Templates → Confirm signup**,
set the subject to **Your Koto verification code**, and replace the message body
with the template file. Save the template, then select **Resend code** in Koto
to receive a new email.
Configure a custom SMTP sender and check the project's resend limits. Test
new-user registration, email confirmation, and returning password sign-in
before production rollout. Accounts created through the former email-code
flow need a password set through Supabase account recovery before signing in.

Learning setup follows the account. Saved vocabulary and review history stay
in the current browser, scoped to the signed-in account.
