# Price Drop Tracker

A personal fashion price monitor. Add items once, get emailed when they drop to your target discount. Searches run automatically every day at 08:00 UTC.

## Deploy in ~10 minutes

### 1. Push to GitHub
- Create a new repo on github.com (can be private)
- Upload this folder, or run:
  ```
  git init
  git add .
  git commit -m "init"
  git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
  git push -u origin main
  ```

### 2. Deploy to Vercel
- Go to vercel.com, sign in with GitHub
- Click "Add New Project" → import your repo
- Click Deploy (don't set env vars yet — do that next)

### 3. Add Vercel KV (persistent storage)
- In your Vercel project dashboard, go to **Storage** tab
- Click **Create** → **KV Database** → follow the prompts
- Vercel will auto-populate `KV_REST_API_URL` and `KV_REST_API_TOKEN` in your env vars

### 4. Set environment variables
In Vercel project → Settings → Environment Variables, add:

| Variable | Value |
|---|---|
| `ANTHROPIC_API_KEY` | Your key from console.anthropic.com |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | Your Gmail address |
| `SMTP_PASS` | Gmail App Password (see below) |
| `CRON_SECRET` | Any random string (e.g. output of `openssl rand -hex 32`) |

**Gmail App Password:**
1. Go to myaccount.google.com → Security
2. Enable 2-Step Verification if not already on
3. Search "App passwords" → create one named "Price Drop Tracker"
4. Use the 16-char password as `SMTP_PASS`

### 5. Redeploy
After setting env vars, go to Deployments → click the three dots on the latest deploy → **Redeploy**

### 6. Done
Visit your Vercel URL. Add items to your watchlist. Searches run daily at 08:00 UTC automatically.

---

## Notes
- The cron runs at 08:00 UTC daily. Each item search takes ~30 seconds (web search + AI). If you have many items, searches are sequential.
- You can also trigger a manual search per item from the UI.
- Items stay on your watchlist until you remove them. The last search result is always shown.
- Vercel KV free tier: 30,000 requests/month — plenty for personal use.
- Vercel hobby plan cron: runs once per day, which is exactly what we need.
