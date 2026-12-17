# Deployment Guide

This guide deploys ShareShelf on free-tier services:

| Piece | Service |
| --- | --- |
| Database | MongoDB Atlas (M0 free cluster) |
| Images | Cloudinary (free plan) |
| Backend API | Render (free web service) |
| Frontend | Vercel (free Hobby plan) |
| Source | GitHub |

Work through the steps in order. Each step produces a value the next one needs, so keep a scratch note of:

- `MONGODB_URI`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `JWT_SECRET`
- The Render API URL, for example `https://shareshelf-api.onrender.com`
- The Vercel site URL, for example `https://shareshelf.vercel.app`

Never commit real values. They belong only in the hosting dashboards and in your local `.env` files, which are git-ignored.

---

## 1. Create a MongoDB Atlas database

1. Sign up at <https://www.mongodb.com/cloud/atlas> and create a project.
2. Choose **Build a database**, select the **M0 Free** tier, and pick a region near your users (for example Mumbai, `ap-south-1`).
3. Give the cluster a name and create it. This takes a few minutes.

### Create a database user

1. Go to **Security → Database Access → Add New Database User**.
2. Choose **Password** authentication. Generate a strong password and copy it.
3. Set **Built-in Role** to **Read and write to any database**. Save.

### Configure network access

1. Go to **Security → Network Access → Add IP Address**.
2. Choose **Allow access from anywhere** (`0.0.0.0/0`).

Render's outbound IP addresses change, so restricting by IP is impractical on the free tier. The database user and password are what protect the data. Use a strong password, and rotate it if it leaks.

### Get the connection string

1. Go to **Database → Connect → Drivers**.
2. Copy the `mongodb+srv://…` string.
3. Replace `<password>` with your database user's password. Append the database name, for example `…mongodb.net/shareshelf?retryWrites=true&w=majority`.

This is your **`MONGODB_URI`**.

> The application uses transactions for borrow approvals. Atlas clusters are replica sets, so transactions work with no extra setup.

---

## 2. Create a Cloudinary account

1. Sign up at <https://cloudinary.com> and open the **Dashboard**.
2. Copy the **Cloud name**, **API Key**, and **API Secret**.

These are your **`CLOUDINARY_CLOUD_NAME`**, **`CLOUDINARY_API_KEY`**, and **`CLOUDINARY_API_SECRET`**. Keep the API secret out of the frontend and out of git.

---

## 3. Generate a JWT secret

Run this on your machine and copy the output. It is your **`JWT_SECRET`**:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

---

## 4. Test locally first (recommended)

Before deploying, confirm the app works with your credentials.

```bash
cd backend
cp .env.example .env          # then fill in the values from steps 1–3
npm install
npm run seed                  # optional demo data
npm run dev                   # API on http://localhost:5000

cd ../frontend
cp .env.example .env          # leave VITE_API_URL empty for local dev
npm install
npm run dev                   # app on http://localhost:5173
```

Open <http://localhost:5173>, log in as `asha@shareshelf.demo` / `Demo@12345`, and create a listing with a photo. This confirms Atlas, Cloudinary, and auth all work.

---

## 5. Push the project to GitHub

From the project root (the folder that contains `frontend/` and `backend/`):

```bash
git init
git add .
git status                    # check: no .env files should be listed
git commit -m "Initial commit: ShareShelf MERN platform"
git branch -M main
git remote add origin https://github.com/<your-username>/shareshelf.git
git push -u origin main
```

If `git status` lists a `.env` file, stop and check the `.gitignore` before committing.

---

## 6. Deploy the backend to Render

1. Sign up at <https://render.com> with your GitHub account and authorise access to the repository.
2. Click **New → Web Service** and select the `shareshelf` repository.
3. Configure the service:

| Setting | Value |
| --- | --- |
| Name | `shareshelf-api` |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | Free |

4. Under **Environment**, add these variables. Replace the placeholders with your values.

| Key | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | your Atlas connection string |
| `JWT_SECRET` | the value from step 3 |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_URL` | your Vercel URL, for example `https://shareshelf.vercel.app` (no trailing slash) |
| `CLOUDINARY_CLOUD_NAME` | from step 2 |
| `CLOUDINARY_API_KEY` | from step 2 |
| `CLOUDINARY_API_SECRET` | from step 2 |

> `PORT` is set by Render automatically. Do not set it yourself.

5. Click **Create Web Service** and wait for the first deploy to finish.
6. Open `https://<your-service>.onrender.com/api/health`. You should see `"database": "connected"`.

> **Deploy order.** `CLIENT_URL` needs your Vercel URL, and the frontend needs your Render URL. Deploy the backend first with a placeholder `CLIENT_URL`, then update it after step 7. Render redeploys automatically when environment variables change.

### Seed the demo data (optional)

Run the seed once against the production database from your machine. It refuses to run if an admin already exists.

```bash
cd backend
MONGODB_URI="<your Atlas connection string>" JWT_SECRET=anything npm run seed
```

Use this only for a demonstration deployment. Demo accounts use well-known passwords, so do not seed a production database with real member data.

---

## 7. Deploy the frontend to Vercel

1. Sign up at <https://vercel.com> with GitHub.
2. Click **Add New → Project** and import the `shareshelf` repository.
3. Configure the project:

| Setting | Value |
| --- | --- |
| Framework Preset | Vite |
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

4. Under **Environment Variables**, add:

| Key | Value |
| --- | --- |
| `VITE_API_URL` | `https://<your-service>.onrender.com/api` (include `/api`, no trailing slash) |

5. Click **Deploy**.

`frontend/vercel.json` rewrites all paths to `index.html`, so deep links such as `/items/123` or a page refresh on `/dashboard` work.

> **Vite bakes environment variables in at build time.** If you change `VITE_API_URL`, you must trigger a redeploy (**Deployments → … → Redeploy**). Changing the value in the dashboard alone does nothing to the running site.

Copy the Vercel URL, go back to Render, and set `CLIENT_URL` to exactly that origin.

---

## 8. Production CORS and cookie settings

ShareShelf's frontend and API run on different domains, so the session cookie must work across sites. The backend handles this automatically when `NODE_ENV=production`:

| Setting | Development | Production |
| --- | --- | --- |
| Cookie `SameSite` | `Lax` | `None` |
| Cookie `Secure` | `false` | `true` (HTTPS only) |
| CORS origin | `CLIENT_URL` | `CLIENT_URL` (must match exactly) |
| CORS credentials | enabled | enabled |

Checklist:

- `CLIENT_URL` in Render equals the Vercel origin exactly, with `https://` and no trailing slash. Multiple origins can be separated by commas.
- `NODE_ENV` is `production` on Render. Without it, cookies are not marked `Secure` and `SameSite=None` is not used, so browsers may reject them.
- The frontend's `VITE_API_URL` points to the HTTPS Render URL, not `localhost`.

---

## 9. Test the deployed APIs

Replace `API` with your Render base URL including `/api`.

```bash
# Health
curl -s "$API/health"

# Public listings
curl -s "$API/items?limit=3"

# Login (saves the cookie to a file)
curl -s -c cookies.txt -H "Content-Type: application/json" -H "X-Requested-With: ShareShelf" \
  -d '{"email":"asha@shareshelf.demo","password":"Demo@12345"}' "$API/auth/login"

# Session check
curl -s -b cookies.txt "$API/auth/me"

# CSRF guard: this must return 403
curl -s -X POST "$API/auth/logout"
```

Then run the same flows in the browser: register, create a listing with a photo, request an item from a second account, approve it, and check the notification bell.

---

## 10. Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Frontend shows "Unable to reach ShareShelf" | `VITE_API_URL` is wrong or missing, or the variable was changed without a redeploy. Check the value and redeploy. |
| Browser console: CORS error mentioning "Access-Control-Allow-Origin" | `CLIENT_URL` on Render does not match the Vercel origin exactly. Fix the value. Render redeploys automatically. |
| Login succeeds but the user is logged out on refresh | The cookie was not stored. Check that `NODE_ENV=production` is set on Render and that the API URL uses HTTPS. In Safari or with strict third-party cookie blocking, see the note below. |
| `403 Invalid request origin` on every action | The request is missing the `X-Requested-With: ShareShelf` header. The shared Axios client sets it; check any direct `fetch` calls. |
| `MongooseServerSelectionError` or "connection refused" in Render logs | Atlas network access does not include `0.0.0.0/0`, or the `MONGODB_URI` password is wrong or unencoded. Special characters in the password must be URL-encoded. |
| `Cannot read properties of undefined (reading 'upload_stream')` or image upload returns 502 | Cloudinary variables are missing or wrong on Render. Check all three values. |
| Deep link returns Vercel's 404 page | `frontend/vercel.json` is missing from the deployed root directory. Confirm **Root Directory** is `frontend`. |
| First request takes 30–60 seconds | Render's free tier sleeps after inactivity and wakes on the next request. This is expected on the free plan. |
| Registration says "Too many attempts" | The auth rate limit (20 per 15 minutes per IP) was reached. Wait 15 minutes, or test from another network. |
| Render build fails on `npm install` | Confirm **Root Directory** is `backend` and Node is 18.17 or newer. |

### Third-party cookie note

Because the frontend and API are on different domains, the session cookie is a third-party cookie. Most desktop browsers allow it. Some browsers (Safari, and Chrome in some privacy modes) may block it. Two fixes are available:

1. **Use a shared parent domain.** Put the frontend at `app.example.com` and the API at `api.example.com`. Browsers treat these as the same site, and the cookie works everywhere.
2. **Proxy the API through Vercel.** Add a rewrite in `vercel.json` that forwards `/api/*` to the Render URL, and set `VITE_API_URL=/api`. The cookie then becomes first-party.

Either change is a configuration change, not a code change.
