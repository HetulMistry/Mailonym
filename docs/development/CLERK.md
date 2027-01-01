# Google sign-in with Clerk

1. Create a Clerk application and enable **Google** under social connections. Enable sign-up and avoid extra required profile fields or additional authentication steps for this initial custom flow. Disable other sign-in methods in Clerk; Mailonym handles its own email links.
2. Copy the publishable and secret keys from the same instance. Export them in the server terminal as `MAILONYM_CLERK_PUBLISHABLE_KEY` and `MAILONYM_CLERK_SECRET_KEY`. Set `MAILONYM_PUBLIC_URL` to the exact browser origin, such as `http://127.0.0.1:5173`. Do not mix localhost and 127.0.0.1. Keys are runtime server settings: no Vite secret or frontend rebuild is required.
3. Start `bun run dev:local`, which reads the keys from `.env` as well as the shell. `bun run dev:server` reads only the shell environment. Compose reads `.env` and passes the two Clerk keys into the app service.
4. Use **Continue with Google** on `/login`. Clerk handles Google's provider callback. Mailonym handles `/sso-callback`, then `/auth/complete`, and creates its own session before opening `/app`. Configure these URLs and the application origin wherever the Clerk dashboard requests application redirects. Google OAuth client credentials and Google's authorized callback URI belong in Clerk; use the callback shown by Clerk, not a Mailonym API URL.
5. For production use a Clerk production instance, configure its domain/DNS and Google credentials as directed by Clerk, and serve Mailonym over HTTPS. Set the public URL to that exact origin. The server needs outbound HTTPS to `api.clerk.com`; the browser needs the instance Frontend API and Cloudflare challenge service.

```powershell
$env:MAILONYM_PUBLIC_URL = "http://127.0.0.1:5173"
$env:MAILONYM_CLERK_PUBLISHABLE_KEY = "pk_test_REPLACE_ME"
$env:MAILONYM_CLERK_SECRET_KEY = "sk_test_REPLACE_ME"
bun run dev:server
```

Never commit secret keys. Only the publishable key is returned to browsers. Tokens, provider profiles and secrets are never logged. Leave both Clerk keys unset to run entirely with SMTP magic links and the development preview. Existing email/old Google accounts are not silently merged; use the original email sign-in method until explicit linking is implemented. Do not change Clerk instances for an installation without a migration plan for provider identities.

The current dashboard still contains sample data. Clerk is an identity handoff, not ongoing authorization: the app session is local and lasts up to 30 days, and Clerk revocation does not revoke it. A successful handoff signs out the temporary Clerk session. Google credentials were not available for an end-to-end live provider test.
