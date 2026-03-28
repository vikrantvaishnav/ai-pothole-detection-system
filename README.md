# 🕳️ PotholeWatch — Setup Guide

## Your Stack
- **Frontend + API**: NextJS → Vercel (free)
- **AI Detection**: Your Flask + Roboflow → Render.com (free)
- **Database**: MongoDB Atlas (free)
- **Images**: Cloudinary (free)
- **Emails**: Resend.com (free)

---

## Step 1 — Install & Run Locally

```bash
cd pothole-app
npm install
```

Copy the env file:
```bash
cp .env.local.example .env.local
```

Fill in `.env.local` with your keys (see Step 2), then:
```bash
npm run dev
# App runs at http://localhost:3000
```

Your Flask runs separately:
```bash
# In a different terminal
python app.py
# Flask runs at http://localhost:5000
```

---

## Step 2 — Get Free API Keys

### MongoDB Atlas (Database)
1. Go to https://cloud.mongodb.com
2. Create free account → New Project → Free Cluster (M0)
3. Database Access → Add user → copy username/password
4. Network Access → Allow from anywhere (0.0.0.0/0)
5. Connect → Drivers → copy connection string
6. Paste into `.env.local` as `MONGODB_URI`

### Resend (Emails)
1. Go to https://resend.com → Sign up free
2. API Keys → Create API Key
3. Paste into `.env.local` as `RESEND_API_KEY`

### Cloudinary (Image Storage)
1. Go to https://cloudinary.com → Sign up free
2. Dashboard → copy Cloud Name
3. Settings → Upload → Add upload preset (Unsigned mode)
4. Paste cloud name and preset into `.env.local`

---

## Step 3 — Create Admin User

After setting up MongoDB, run once:
```bash
node scripts/createAdmin.js
```
This creates admin@potholewatch.in / admin123
Change the email/password inside the script first!

---

## Step 4 — Deploy Online (Free)

### Deploy Flask to Render.com
1. Push Flask code to GitHub
2. Go to https://render.com → New Web Service
3. Connect GitHub repo
4. Settings:
   - Build command: `pip install -r requirements.txt`
   - Start command: `gunicorn app:app`
5. Deploy → copy your URL (e.g. https://yourapp.onrender.com)
6. Update `NEXT_PUBLIC_FLASK_URL` in Vercel env vars

### Deploy NextJS to Vercel
1. Push this project to GitHub
2. Go to https://vercel.com → Import project
3. Add all environment variables from `.env.local`
4. Deploy → your app is live! 🎉

---

## Pages

| Page | URL | Access |
|---|---|---|
| Home | / | Public |
| Report Pothole | /report | Citizen login required |
| View Complaints | /complaints | Public |
| Map + Heatmap | /map | Public |
| Stats + Funding | /stats | Public |
| Admin Dashboard | /admin | Admin login only |
| Login | /login | Public |
| Register | /register | Public |

---

## How Flask Connects to NextJS

Your Flask `/detect` endpoint is called from `/pages/report.js`:

```
User uploads image on /report
    → NextJS sends image to NEXT_PUBLIC_FLASK_URL/detect
    → Flask calls Roboflow API
    → Returns { status, detections: [{ confidence, severity }] }
    → NextJS shows result + saves to MongoDB
```

Flask must have CORS enabled (already done in your code ✅)
