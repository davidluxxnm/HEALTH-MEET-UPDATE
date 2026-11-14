# HEALTH MEET deployment guide

## Architecture and repository layout

- Frontend: React 19, Vite 6, React Router, Axios. Deploy the frontend repository to Vercel.
- Backend: Node.js, Express 5, Mongoose 9. Deploy `backend-health` to Render.
- Database: MongoDB Atlas. The backend reads `MONGO_URI`.
- Doctor images: Multer validates and stores photos on the backend filesystem. In Render, mount a persistent disk and set `UPLOADS_DIR`; otherwise uploaded images can be lost when an instance is replaced.

The existing Git repository is a monorepo at `frontend-health/HEALTH-MEET-UPDATE`. It contains the frontend at its root and a deployable backend copy under `backend-health/`. The original sibling `health-meet/backend-health` folder was left untouched; make future backend changes in the copy inside the Git repository so those changes are included in deployments.

## Environment variables

Configure these in the relevant service dashboard. Never commit `.env` files or put secrets in Vite variables.

### Render backend

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | Yes | Set to `production`; enables production configuration checks. |
| `MONGO_URI` | Yes | MongoDB Atlas connection URI. |
| `JWT_SECRET` | Yes | Random secret of at least 32 characters. |
| `ADMIN_EMAIL` | Yes | Email for the configured super-admin account. |
| `ADMIN_PASSWORD` | Yes | Super-admin password; the server requires at least 12 characters and synchronizes this account at startup. |
| `CLIENT_URL` | Yes | Comma-separated, exact HTTPS frontend origins allowed by CORS. |
| `PORT` | Platform-provided | Render supplies this; local development defaults to `4500`. |
| `JWT_EXPIRES_IN` | No | JWT lifetime; defaults to `7d`. |
| `UPLOADS_DIR` | Recommended | Doctor-photo directory on the Render persistent disk, e.g. `/var/data/uploads/doctors`. If unset, local development uses `backend-health/uploads/doctors`. |

Generate a JWT secret locally without sharing it:

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### Vercel frontend

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | The backend HTTPS origin, e.g. `https://<your-service>.onrender.com` (origin only; no `/api` suffix). |

The Vite client rejects a missing, localhost, or non-HTTPS API URL in production builds. This variable is public configuration, not a secret.

For local development, `.env.example` points to `http://localhost:4500`. Copy it to `.env.local` if needed. `backend-health/.env.example` documents the backend's local defaults.

## MongoDB Atlas

1. Create a cluster and a dedicated database user for the application; grant only the database permissions the app needs.
2. Add Render's outbound IP addresses to Atlas Network Access. Prefer a static egress IP/range where available; avoid opening access to `0.0.0.0/0` unless necessary.
3. Copy the Atlas SRV connection URI into Render's `MONGO_URI` setting. URL-encode special characters in the database username or password.
4. Set `NODE_ENV`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `CLIENT_URL` in Render before starting the service.
5. The backend connects before listening and exposes `GET /health`; it returns `200` when MongoDB is connected and `503` otherwise.

The seed command is optional and is for the five sample doctor profiles only:

```sh
cd backend-health
npm run seed:demo-doctors
```

It upserts records by `seedKey` and does not delete other database records. Run it only against the intended database.

## Render backend deployment

1. Use the existing GitHub repository; it now contains `backend-health/`.
2. Create a Render **Web Service** from that repository.
3. Set the runtime to Node and the root directory to `backend-health`.
4. Set the build command to `npm ci` and the start command to `npm start`.
5. Add the environment variables above. Set `CLIENT_URL` to the Vercel production origin, for example `https://your-site.vercel.app`. Add any required preview origins explicitly as comma-separated values; do not use a wildcard.
6. Attach a persistent disk mounted at `/var/data` and set `UPLOADS_DIR=/var/data/uploads/doctors`. Confirm the disk is available for the chosen Render plan.
7. Configure Render's health-check path as `/health`.
8. After deployment, copy the Render service's HTTPS origin for `VITE_API_BASE_URL`.

The service binds to Render's `PORT`, limits uploaded doctor photos to 5 MB, and serves the saved files under `/uploads/doctors/`.

## Vercel frontend deployment

1. Import the existing frontend Git repository into Vercel.
2. Set the root directory to `.` (the frontend repository already contains `package.json`).
3. Use `npm ci` for install, `npm run build` for build, and `dist` as the output directory.
4. Add `VITE_API_BASE_URL` with the Render HTTPS origin in Vercel's Production environment. Add it to Preview if previews should use the same backend.
5. Deploy and verify that the generated site uses the Render API origin, not localhost.

`vercel.json` already rewrites client-side routes to `index.html`, so paths such as `/services` and `/doctor/:id` continue to work after refresh.

## GitHub and secret handling

- Keep frontend and backend `.env` files local; both projects now ignore `.env` variants while allowing `.env.example`.
- Do not commit credentials, Atlas connection strings, JWT secrets, or admin passwords.
- The backend ignores `node_modules` and uploaded doctor files. The frontend ignores `node_modules`, `dist`, and environment files.
- If a secret was ever committed or shared, rotate it in the provider and update the service environment; removing it from the latest commit alone is not sufficient.
- Review the repository contents before pushing. The deployment copy at `backend-health/` is the backend source tracked by this existing repository; the sibling backend directory is not.

After reviewing the current working tree, stage only the intended deployment changes. This checkout already has other modified and untracked application files, so do not use `git add .`:

```sh
git status --short
git diff
git add -- DEPLOYMENT.md backend-health .env.example
git add -p -- .gitignore src/services/api.js src/App.jsx src/components/AdminDashboard.jsx src/components/BookAppointment.jsx src/components/Doctor.jsx src/components/Home.jsx src/components/ServicesContents.jsx
git diff --cached --check
git diff --cached
git commit -m "Prepare HEALTH MEET for production deployment"
git fetch origin
git status --short --branch
git push origin main
```

`git add -p` lets you stage only the relevant hunks from files that contain other local edits. Inspect any untracked file shown by `git status` before adding it. If `origin/main` advances before the push, rebase the local commit onto the fetched branch and resolve conflicts normally; never force-push.

## Post-deployment verification checklist

- `GET https://<render-service>/health` returns `200` with `success: true`.
- `GET https://<render-service>/api/doctors` returns the current MongoDB doctor records.
- Login works for a patient and the configured admin; admin-only user, message, and doctor mutations reject non-admin requests.
- `/services`, `/doctor`, and `/doctor/<id>` load and survive a browser refresh on Vercel.
- The browser's network panel shows API calls to the Render HTTPS origin and no CORS or mixed-content errors.
- Create a doctor with a JPG, JPEG, PNG, and WEBP photo; verify the preview, saved profile image, and its `/uploads/doctors/...` URL.
- Verify unsupported formats and files over 5 MB are rejected, photo replacement works, and removing a photo clears it.
- Restart/redeploy the Render service and confirm uploaded photos still load from the persistent disk.
- Confirm doctor create, update, and delete operations from the admin dashboard and that the public listing reflects changes.
- Confirm neither `.env` file nor uploaded files are present in GitHub.

## Current validation and known limitations

- Frontend production build and backend syntax checks should be run from their respective project directories.
- There are no dedicated frontend or backend automated test scripts in the current package manifests.
- Live API, authentication, and Atlas tests require a reachable MongoDB instance and deployment environment variables; the local MongoDB endpoint previously refused connections.
- The full frontend lint command currently reports existing unused-variable errors in `AdminDashboard.jsx` and `Users.jsx`, plus an existing hook-dependency warning in `Home.jsx`.
- `backend-health/config/db.js` exists, but `server.js` performs the actual connection directly; no deployment depends on that helper.
