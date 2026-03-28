# 🕳️ AI Pothole Detection System

> Automatically detect and report road potholes using AI-powered image analysis.  
> Built with **Next.js** · **Flask** · **MongoDB** · **Google Gemini Vision**

---

## 🚀 Tech Stack

| Layer | Technology  |
|-------|---------------|
| Frontend | Next.js 14 + TailwindCSS |
| Backend API | Python Flask |
| Database | MongoDB Atlas |
| AI Model | Google Gemini Vision (gemini-2.5-flash) |
| Auth | JWT + NextAuth |

---
Project
## 📁 Project Structure

```
pothole-detection/
├── frontend/                  ← Next.js App
│   ├── app/
│   │   ├── page.tsx           ← Home / Upload Page
│   │   ├── dashboard/         ← Admin Dashboard
│   │   └── report/[id]/       ← Single Report View
│   ├── components/
│   │   ├── UploadForm.tsx
│   │   ├── MapView.tsx
│   │   └── PotholeCard.tsx
│   └── .env.local
│
├── backend/                   ← Flask API
│   ├── app.py                 ← Main API Entry Point
│   ├── routes/
│   │   ├── detect.py          ← Gemini AI Detection
│   │   ├── reports.py         ← CRUD Operations
│   │   └── auth.py            ← Admin Auth
│   ├── models/
│   │   └── pothole.py         ← Data Schema
│   ├── requirements.txt
│   └── .env
│
└── README.md
```

---

## ⚙️ System Workflow

```
User uploads image
       │
       ▼
Next.js Frontend
(Report form + GPS)
       │
       ▼ POST /api/detect
Flask Backend
       │
       ▼
Google Gemini Vision API
(Detects pothole, severity, confidence)
       │
       ▼
MongoDB Atlas
(Saves full report)
       │
       ▼
Admin Dashboard (Next.js)
(Map view, filter, update status)
```

### Step-by-step:

1. **User** opens the web app and fills out the report form
2. **User** uploads a photo of the pothole + GPS coordinates (optional)
3. **Next.js** sends a `POST` request to Flask `/api/detect`
4. **Flask** forwards the image to Google Gemini Vision model
5. **Gemini** returns: detected (yes/no), severity (low/medium/high), confidence %
6. **Flask** saves the full report (image, location, AI result) to MongoDB
7. **Report ID** is returned → user sees confirmation screen
8. **Admin** logs in to dashboard and views all reports on a map
9. **Admin** can filter by severity, date, status and mark potholes as repaired

---

## 🛠️ Installation

### Prerequisites

- Node.js v18+
- Python 3.9+
- MongoDB Atlas account → [cloud.mongodb.com](https://cloud.mongodb.com)
- Google AI Studio account → [aistudio.google.com](https://aistudio.google.com)

---

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/pothole-detection.git
cd pothole-detection
```

---

### 2. Setup Backend (Flask)

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Mac / Linux
source venv/bin/activate

pip install -r requirements.txt
```

---

### 3. Configure Backend Environment

Create a `.env` file inside `backend/`:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/potholefix?retryWrites=true&w=majority
MONGODB_DATABASE_NAME=potholefix

AUTH_SESSION_SECRET=replace-with-a-long-random-secret
ADMIN_TOKEN_SECRET=replace-with-a-long-random-secret

GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash
GEMINI_VISION_MODEL=gemini-2.5-flash
```

> 💡 Generate secrets by running:
> ```bash
> node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
> ```

---

### 4. Run Flask Backend

```bash
python app.py
```

Flask runs at: `http://localhost:5000`

---

### 5. Setup Frontend (Next.js)

```bash
cd ../frontend
npm install
```

---

### 6. Configure Frontend Environment

Create a `.env.local` file inside `frontend/`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXTAUTH_SECRET=replace-with-a-long-random-secret
NEXTAUTH_URL=http://localhost:3000
```

---

### 7. Run Next.js Frontend

```bash
npm run dev
```

Frontend runs at: `http://localhost:3000`

---

## 🌐 API Endpoints (Flask)

| Method | Endpoint | Description | Body / Params |
|--------|----------|-------------|---------------|
| `POST` | `/api/detect` | Upload image & run AI detection | multipart: `image`, `lat`, `lng` |
| `GET` | `/api/reports` | Get all pothole reports | Query: `status`, `severity` |
| `GET` | `/api/reports/:id` | Get a single report | URL param: `id` |
| `PUT` | `/api/reports/:id` | Update repair status | JSON: `{ status }` |
| `DELETE` | `/api/reports/:id` | Delete a report | URL param: `id` |
| `POST` | `/api/auth/login` | Admin login | JSON: `{ email, password }` |

---

## 🗄️ Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Value / Source | Purpose |
|----------|---------------|---------|
| `MONGODB_URI` | MongoDB Atlas connection string | Connects Flask to database |
| `MONGODB_DATABASE_NAME` | `potholefix` | Target database name |
| `AUTH_SESSION_SECRET` | Random 64-char string | Secures user sessions |
| `ADMIN_TOKEN_SECRET` | Random 64-char string | Signs admin JWT tokens |
| `GEMINI_API_KEY` | Google AI Studio | Authenticates Gemini API calls |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Text generation model |
| `GEMINI_VISION_MODEL` | `gemini-2.5-flash` | Image analysis model |

### Frontend (`frontend/.env.local`)

| Variable | Value | Purpose |
|----------|-------|---------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000` | Flask backend URL |
| `NEXTAUTH_SECRET` | Random secret string | NextAuth session secret |
| `NEXTAUTH_URL` | `http://localhost:3000` | App base URL for auth |

---

## 🔒 Security

- ✅ Never commit `.env` or `.env.local` — both are in `.gitignore`
- ✅ Rotate your MongoDB password if it was ever exposed publicly
- ✅ Use strong randomly generated secrets for all secret variables
- ✅ Restrict MongoDB Atlas network access to your server IP only
- ✅ Keep your Gemini API key private — it has usage-based billing

---

## 📄 .gitignore

Make sure your `.gitignore` includes:

```
# Environment files
.env
.env.local
.env.*

# Python
venv/
__pycache__/
*.pyc

# Node
node_modules/
.next/

# Uploads
uploads/
*.jpg
*.png
```

---

## 📸 How to Get API Keys

| Key | Where to get it |
|-----|----------------|
| `MONGODB_URI` | MongoDB Atlas → Database → Connect → Drivers |
| `GEMINI_API_KEY` | [aistudio.google.com](https://aistudio.google.com) → Get API Key |
| `AUTH_SESSION_SECRET` | Run `crypto.randomBytes(64).toString('hex')` in Node |
| `ADMIN_TOKEN_SECRET` | Run `crypto.randomBytes(64).toString('hex')` in Node |

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📝 License

This project is licensed under the MIT License.

---

<p align="center">Built with ❤️ using Next.js · Flask · MongoDB · Google Gemini</p>