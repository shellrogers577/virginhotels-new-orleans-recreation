# Virgin Hotels New Orleans website

## Local setup

1. Install dependencies with `npm install`.
2. Start the API with `npm run dev:api` and the website with `npm run dev -- --port 5177`.

When no MongoDB URI is configured, the API uses a permanent local SQLite database at `server/data/accounts.sqlite`. Do not commit this file. This local mode provides verification and reset links directly in the sign-up and recovery screens because no email service is configured. For production or real email delivery, configure MongoDB and Resend.

## Required environment settings

- `MONGODB_URI`: connection URI for your existing MongoDB deployment.
- `MONGODB_DB`: database name to use in that deployment.
- `SESSION_SECRET`: a private, random secret (at least 32 characters); keep it out of source control.
- `APP_ORIGIN`: exact browser origin, including protocol, hostname, and port (for example `http://localhost:5173`). Email links use this origin and API writes reject other origins.
- `RESEND_API_KEY`: API key for the configured Resend email account, used for verification and password-reset mail.
- `EMAIL_FROM`: sender address verified with that email provider.

`API_PORT` defaults to `3001`. `VITE_API_ORIGIN` defaults to `http://localhost:3001` and is the Vite development proxy target. In production, route `/api` to the API on the same origin as the website and serve it over HTTPS.

GitHub Pages publishes the frontend only. The Pages workflow builds the app at `/virginhotels-new-orleans-recreation/`; account and reservation features still require the Express API, database, and email settings to be deployed separately. GitHub Pages cannot host this API.

For a full-stack Vercel deployment, import this repository with the project root set to the repository root. `vercel.json` configures the Vite build and client-side routes, while the `api` functions serve the Express API. Configure `MONGODB_URI`, `MONGODB_DB`, `SESSION_SECRET`, `APP_ORIGIN`, `RESEND_API_KEY`, and `EMAIL_FROM` in Vercel's production environment settings before enabling real account flows. Use the existing MongoDB database to preserve accounts, and set `APP_ORIGIN` to the exact production site origin (for example, `https://your-project.vercel.app`); the GitHub Pages site does not provide the API.

## Verification

Run `npm run test:api` to exercise account registration, email verification, password hashing and reset, login/logout, reservation creation, and per-account reservation access. Run `npm run build` and `npm run lint` to check the client.

Reservation requests are stored in the database and linked to the signed-in customer. Payment status remains awaiting payment until a configured payment provider confirms a transaction. The site does not integrate with hotel live inventory, so a saved request is not a confirmed hotel reservation.
