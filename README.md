# Virgin Hotels New Orleans website

## Local setup

1. Install dependencies with `npm install`.
2. Start the API with `npm run dev:api` and the website with `npm run dev -- --port 5177`.

When no MongoDB URI is configured, the API uses a permanent local SQLite database at `server/data/accounts.sqlite`. Do not commit this file. Accounts can sign up and sign in without email verification. Local password recovery links are shown directly in the recovery screen; production password-reset email requires an email provider.

## Required environment settings

- `MONGODB_URI`: connection URI for your existing MongoDB deployment.
- `MONGODB_DB`: database name to use in that deployment.
- `SESSION_SECRET`: a private, random secret (at least 32 characters); keep it out of source control.
- `APP_ORIGIN`: exact browser origin, including protocol, hostname, and port (for example `http://localhost:5173`). Email links use this origin and API writes reject other origins.
- `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`: optional SMTP credentials and sender address for staff verification and password-reset emails. For Gmail, use `smtp.gmail.com`, port `465`, secure `true`, and a Google App Password (not your account password); Gmail requires 2-Step Verification. Keep `SMTP_PASS` secret.
- `RESEND_API_KEY`: optional alternative to SMTP; the sending domain must be verified with Resend.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`: optional SMTP server settings; defaults are `smtp.gmail.com`, `465`, and secure TLS.
- `PAYMENT_ADMIN_EMAILS`: comma-separated email allowlist for staff who can record payments received outside the site. Never use this to mark an unreceived payment as paid.
- `PAYMENT_ADMIN_ACCESS_CODE`: private staff access code, at least 24 characters. Store it as a Vercel Secret, never in source control. Allowlisted staff must enter it after signing in; verification lasts for that session and changing the code revokes existing code-verified sessions.

`API_PORT` defaults to `3001`. `VITE_API_ORIGIN` defaults to `http://localhost:3001` and is the Vite development proxy target. In production, route `/api` to the API on the same origin as the website and serve it over HTTPS.

GitHub Pages publishes the frontend only. The Pages workflow builds the app at `/virginhotels-new-orleans-recreation/`; account and reservation features still require the Express API and database to be deployed separately. Email settings are optional for password recovery. GitHub Pages cannot host this API.

For a full-stack Vercel deployment, import this repository with the project root set to the repository root. `vercel.json` configures the Vite build and client-side routes, while the `api` functions serve the Express API. Configure `MONGODB_URI`, `MONGODB_DB`, `SESSION_SECRET`, and `APP_ORIGIN` in Vercel's production environment settings for account and reservation features. Set `PAYMENT_ADMIN_EMAILS` to the exact staff account email(s) eligible to record offline payments and set `PAYMENT_ADMIN_ACCESS_CODE` as a Secret; eligible staff enter this code after signing in. SMTP or Resend is optional for password-reset messages and legacy email links. Use the existing MongoDB database to preserve accounts, and set `APP_ORIGIN` to the exact production site origin (for example, `https://your-project.vercel.app`); the GitHub Pages site does not provide the API.

## Verification

Run `npm run test:api` to exercise account registration, password hashing and reset, login/logout, reservation creation, and per-account reservation access. Run `npm run build` and `npm run lint` to check the client.

Reservation requests are stored in the database and linked to the signed-in customer. Customers can open a prefilled email draft to the configured payment-admin inbox from checkout or their account and attach payment proof for manual review. Sending that email does not change payment status; staff must verify receipt and record an offline payment in the admin tools. Staff allowlisted with `PAYMENT_ADMIN_EMAILS` must enter the configured staff access code after signing in before using those tools. The site does not process card payments or integrate with hotel live inventory, so a saved request is not a confirmed hotel reservation.
