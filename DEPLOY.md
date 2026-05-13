# Railway Deployment Guide — Hospital EMR System

## Architecture on Railway

```
Railway Project
├── PostgreSQL (plugin)         → Database
├── emr-backend (service)       → Node.js API on port 3000
└── emr-admin (service)         → Next.js admin panel on port 3000
```

Railway provides **free Let's Encrypt SSL** on all custom domains — this fixes the Android app's self-signed cert issue.

---

## Step 1: Create Railway Project

1. Go to [railway.app](https://railway.app) and sign in
2. Click **"New Project"**
3. Select **"Empty Project"**

---

## Step 2: Add PostgreSQL Database

1. In your project, click **"+ New"** → **"Database"** → **"PostgreSQL"**
2. Wait for it to provision
3. Click the PostgreSQL service → **"Variables"** tab
4. Copy the `DATABASE_URL` — you'll need it

---

---

## Step 3: Deployment (Automatic Database Init)

I have updated the code to **automatically initialize the database** on the first deployment. You don't need to run scripts manually anymore!

---

## Step 4: Deploy Backend API

1. In Railway project, click **"+ New"** → **"GitHub Repo"**
2. Click the service → **"Settings"** → set **Root Directory** to `backend`
3. Go to **"Variables"** tab and add:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | `postgresql://${{PGUSER}}:${{POSTGRES_PASSWORD}}@${{RAILWAY_PRIVATE_DOMAIN}}:5432/${{PGDATABASE}}` |
| `JWT_ACCESS_SECRET` | `bbe3227d82520c437581102f19b34d8a30bc23f9c4da2ba045c578e25e3b753e` |
| `JWT_REFRESH_SECRET` | `372531d8e3861c808bd70b1ea38722ff366f620483af85088db68e62f889a587` |
| `JWT_ACCESS_EXPIRY` | `15m` |
| `JWT_REFRESH_EXPIRY` | `7d` |
| `UPLOAD_DIR` | `./uploads` |

> [!TIP]
> Using the internal `${{...}}` variables is faster and more secure as it doesn't leave Railway's private network.

4. Railway will automatically build and deploy. During the first start, it will detect the empty database and run the schema + seed scripts automatically. Check the **"Deployments"** logs to see it happening!

4. Go to **"Settings"** tab:
   - **Build Command**: (handled by Dockerfile)
   - **Port**: 3000

5. Deploy will auto-trigger. Check **"Deployments"** tab for logs.

6. Once deployed, go to **"Settings"** → **"Networking"** → **"Generate Domain"**
   - You'll get: `emr-backend-xxxx.up.railway.app`
   - Railway auto-provisions Let's Encrypt SSL on this domain

### Custom Domain (for Android app)

To use `emr-api.purplebits.com`:

1. In **"Networking"**, click **"+ Custom Domain"**
2. Enter: `emr-api.purplebits.com`
3. Railway shows a CNAME record — add it to your DNS:
   ```
   CNAME  emr-api.purplebits.com → <railway-provided-target>
   ```
4. Railway auto-issues Let's Encrypt SSL (takes 2-5 minutes)
5. Your Android app now connects to `https://emr-api.purplebits.com/api/` with valid SSL!

---

## Step 5: Deploy Admin Panel

1. Add another service: **"+ New"** → **"GitHub Repo"** or **"Empty Service"**
2. Set **Root Directory** to `admin`

3. **Variables**:
```
NEXT_PUBLIC_API_URL=https://emr-api.purplebits.com/api/v1
```
(Use your actual backend URL from Step 4)

4. **Settings**:
   - Port: 3000

5. Generate domain → `emr-admin-xxxx.up.railway.app`
6. Optional: add custom domain like `emr-admin.purplebits.com`

---

## Step 6: Update Backend CORS

After both services are deployed, update the backend's `CORS_ORIGIN` variable to include the admin panel URL:

```
CORS_ORIGIN=https://emr-admin-xxxx.up.railway.app,https://emr-admin.purplebits.com
```

---

## Step 7: Update Android App

In your Android app, update the base URL:

```kotlin
// OLD (self-signed cert)
const val BASE_URL = "https://emr-api.purplebits.com/api/"

// NEW (valid Let's Encrypt SSL — no cert pinning needed)
const val BASE_URL = "https://emr-api.purplebits.com/api/"
```

**Remove** any `TrustAllCerts` or custom `SSLSocketFactory` code — Railway's Let's Encrypt cert is trusted by all Android devices.

---

## Verify Deployment

```bash
# Health check
curl https://emr-api.purplebits.com/api/v1/health

# Login
curl -X POST https://emr-api.purplebits.com/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}'
```

---

## Railway Free Tier Limits

- **500 hours/month** execution time
- **1 GB RAM** per service
- **1 GB disk** for PostgreSQL
- Custom domains with SSL included
- Auto-sleep after 30min inactivity (wakes on request)

---

## Troubleshooting

| Issue | Fix |
|---|---|
| Build fails | Check "Deployments" tab logs. Ensure Root Directory is set correctly |
| DB connection fails | Verify `DATABASE_URL` variable uses Railway reference `${{Postgres.DATABASE_URL}}` |
| CORS errors | Add admin panel URL to `CORS_ORIGIN` env var |
| SSL not working | Wait 5 min after adding custom domain. Check DNS CNAME is correct |
| Android still shows cert error | Remove custom SSL trust manager. Clear app data. Rebuild APK |
