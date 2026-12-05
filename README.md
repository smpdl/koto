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
`public.learning_setup` table before signing in. Apply the baseline migration
in `supabase/migrations/` to fresh projects. For an existing hosted project,
verify its table, unique `user_id`, grants, and row-level security policies
against the baseline before rollout. If sign-in leads to “Koto couldn’t load”
and the server reports `PGRST205`, check that the app points to the project
where the table was created.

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

### Learner profile

The shared profile is the authenticated user's `learning_setup` row.
`user_id` references the Supabase Auth user, and `setup` contains
`{ proficiency, preferences }`. Proficiency is `novice`, `beginner`,
`intermediate`, `upper_intermediate`, or `advanced`. Preferences require four
booleans: `showFurigana`, `showGrammar`, `showVocabulary`, and
`showNaturalExpressions`. A valid row marks onboarding complete. Settings
shows the N5–N1 practice difficulty derived from the selected proficiency.

- `POST /api/onboarding` saves the full setup and returns `{ saved: true }`.
- `GET /api/profile` returns `{ profile, onboardingCompleted }`. Before
  onboarding, this is `{ "profile": null, "onboardingCompleted": false }`.
- `PATCH /api/profile` takes the full setup and returns the saved profile
  and completion state. It requires a completed profile.

Profile routes use the verified session for ownership. Errors use
`{ error: { code, message } }` with status 400 for invalid input, 401 for
a missing session, 404 for an incomplete profile on update, or 503 for
a storage failure.

Run `node --test tests/profile.test.mjs` for the profile schema checks.
Verify a hosted project's isolation with two test accounts before rollout.
Saved vocabulary and review history stay in the current browser, scoped
to the signed-in account.
