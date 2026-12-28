# Swasthik

Your Local Deals. Your Local World.

| Folder     | What it is                                        | Stack                                        |
| ---------- | ------------------------------------------------- | -------------------------------------------- |
| `backend/` | REST API and background worker (modular monolith) | Express 5, Sequelize 6, MySQL, Redis, BullMQ |
| `mobile/`  | Customer app for Android and iOS                  | Expo SDK 58, React Native, React Navigation  |
| `web/`     | Business area, admin area and account pages       | React, Vite, Tailwind CSS                    |
| `docker/`  | Setup files for the local development database    | MySQL 8.4, Redis 7.4                         |

## Requirements

- Node.js 24 or later
- Docker Desktop, running
- For Android builds: Android Studio (JDK and SDK), or an Expo EAS account
- For iOS builds: a Mac with Xcode, or an Expo EAS account

## First-time setup

```sh
docker compose up -d --wait

cd backend
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed:reference
npm run db:seed:demo       # optional: fictional businesses, offers and accounts
```

Then run each of these in its own terminal:

```sh
cd backend && npm run dev           # API        http://localhost:4000 (docs at /docs)
cd backend && npm run dev:worker    # email, SMS, push, offer expiry and reminders
cd web && npm install && npm run dev        # http://localhost:5173
cd mobile && npm install && npm start       # then a, i or w
```

Without the worker, no email arrives and offers do not expire. Development email is caught by
Mailpit at http://localhost:8025 and never delivered.

Docker publishes MySQL on port **3307** and Redis on **6380**, so they do not clash with XAMPP.

### Accounts

- **Demo accounts**, all with password `Demo@12345`: `customer@swasthik.test`,
  `owner@swasthik.test`, `admin@swasthik.test`, `superadmin@swasthik.test`. Never seed these on a
  public server.
- **First real administrator:** `npm run admin:create -- --email you@example.com --name "Your Name"`.
  Set `ADMIN_PASSWORD` to choose the password; otherwise one is printed once. In the production image
  use `node dist/cli/create-super-admin.js` with the same options.

### Running the mobile app

- `w` opens a browser preview. It is for development only.
- Google Sign-In and push need a development build (`npx expo run:android`, or
  `npx eas-cli@latest build --profile development`); Expo Go does not contain them.
- A phone must be on the same network as the computer. The app finds the API from the Expo address.
  Reset and verification links open `WEB_PUBLIC_URL`, so on a phone use the computer's address
  instead of `localhost`.

## Configuration

### `backend/.env`

The API refuses to start, naming the variable, if one is missing or invalid.

| Variable                                                  | Purpose                                                                     |
| --------------------------------------------------------- | --------------------------------------------------------------------------- |
| `NODE_ENV`, `PORT`, `LOG_LEVEL`                           | Mode, API port (4000) and log level                                         |
| `CORS_ORIGINS`                                            | Browser origins allowed to call the API. Empty when the site proxies `/api` |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | MySQL connection                                                            |
| `DB_POOL_MAX`                                             | Maximum connections per process                                             |
| `DB_SSL`, `DB_SSL_CA_FILE`                                | Verified TLS to MySQL (required in production) and its private CA, if any   |
| `REDIS_URL`                                               | Redis connection. The server must use `maxmemory-policy noeviction`         |
| `TRUST_PROXY`                                             | Number of reverse proxies in front of the API. Rate limits depend on it     |
| `API_PUBLIC_URL`, `WEB_PUBLIC_URL`                        | Public addresses; `WEB_PUBLIC_URL` is used in emailed links                 |
| `JWT_SECRET`                                              | At least 32 random characters. Changing it ends current access tokens       |

### Integrations

Each one is off until its variables are set. "Without it" describes what really happens; nothing
pretends to be the real service.

| Integration        | Variables                                                                                           | Without it                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Email              | `SMTP_URL`, `MAIL_FROM`                                                                             | Development logs the link. Production fails the job and logs an error        |
| SMS (MSG91)        | `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`                                                               | Same as email                                                                |
| Google Sign-In     | `GOOGLE_CLIENT_IDS`; web `VITE_GOOGLE_CLIENT_ID`; mobile variables in `mobile/.env.example`         | Web hides the button; the app says it is not set up                          |
| Google Maps lookup | `GOOGLE_MAPS_API_KEY` (server-side Geocoding)                                                       | Owners enter coordinates or use their device location. Directions still work |
| Push (Firebase)    | `FIREBASE_SERVICE_ACCOUNT_FILE`; `google-services.json` and `GoogleService-Info.plist` in `mobile/` | Notifications appear in the app's list only                                  |
| Photo storage (S3) | `S3_BUCKET`, `S3_REGION`, `S3_PUBLIC_URL`, plus AWS credentials or an IAM role                      | Development uses `backend/storage/`. Production refuses to start             |

Notes for setting them up:

- **SMS in India** needs a DLT-registered sender and a template with one variable named `link`.
- **S3:** the bucket needs a CORS rule allowing `PUT` with `Content-Type` from the website, and public
  reads through `S3_PUBLIC_URL` (CloudFront recommended). Keep the bucket itself private.
- **iOS push** also needs an APNs key uploaded to Firebase.
- Restrict the Geocoding key to that one API and to the server's IP address.

### `web/.env` and `mobile/.env`

See the `.env.example` in each folder. Everything there is compiled into the app and visible to
users, so never add a secret.

## Database

Migrations own the schema; `sequelize.sync()` is never used. From `backend/`:

```sh
npm run db:migrate            # apply pending migrations
npm run db:migrate:status
npm run db:migrate:undo       # roll back the latest (destroys data in dropped tables)
npm run db:seed:reference     # roles, permissions, categories, areas; safe to repeat
npx sequelize-cli migration:generate --name describe-the-change
```

- Never edit a migration that has been shared. Add a new one.
- Update the model in `src/database/models/` with every schema change. The schema test compares
  the two and fails if they differ.
- `businesses.location` and `healthcare_events.location` are calculated by MySQL from latitude and
  longitude. Use the helpers in `src/database/spatial.ts` for radius searches.

## API contract

Routes are declared once with their validation, access rule and response, and the OpenAPI document is
generated from them. After changing a route:

```sh
cd backend && npm run openapi:export
cd ../web && npm run api:types
cd ../mobile && npm run api:types
```

## Checks

All three projects have `npm run typecheck`, `lint`, `format:check` and `test`. GitHub Actions
(`.github/workflows/ci.yml`) runs them, plus migrations down and up, builds and Docker images.

Backend integration tests use the separate `swasthik_test` database. Prepare it once, and again after
changing migrations, with `npm run db:test:reset`. This wipes that test database only.

## Deployment

`docker-compose.prod.yml` runs the site, API, worker and Redis on one server. The same images work on
any container platform.

1. Create a MySQL 8.4 database with TLS and automatic backups, and an S3 bucket.
2. Copy `backend/.env.example` to `backend/.env.production` and fill it in. Use `DB_SSL=true`, a new
   `JWT_SECRET`, an https `WEB_PUBLIC_URL` and an empty `CORS_ORIGINS`.
3. Set `TRUST_PROXY=2`: one for the site's nginx and one for your load balancer.
4. `docker compose -f docker-compose.prod.yml up -d --build --wait`. This applies migrations and
   reference data before the API starts.
5. Put a TLS-terminating proxy in front of port 8080. The site needs HTTPS for login cookies and the
   coupon scanner's camera. It must add the
   client address to `X-Forwarded-For`.
6. Create the first administrator as described above.

The site proxies `/api` to the API, so point the app's `EXPO_PUBLIC_API_URL` at the same address.
`/health/live` and `/health/ready` are the API's health checks. The API and worker finish current work
on `SIGTERM`. Run as many of each as needed; scheduled jobs still run once.

### App stores

```sh
cd mobile
npx eas-cli@latest init
npx eas-cli@latest build --profile production --platform all
```

Set the `EXPO_PUBLIC_` variables for the EAS `production` environment first. Before submitting:

- Confirm the app ID `com.swasthik.app` in `app.config.ts`. It cannot change after release.
- Have the draft `/privacy` and `/terms` pages reviewed by a lawyer and add company contact details.
- Give the stores `https://<site>/privacy` and `https://<site>/delete-account`.
- iOS: Apple's guideline 4.8 generally requires an equivalent privacy-focused login, such as Sign in
  with Apple, next to Google Sign-In. It is not implemented.
- Have a native speaker review the Telugu and Hindi text in `mobile/src/i18n/`.
