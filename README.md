# 🚧 AI Pothole Detection System

An intelligent web application that detects, reports, and manages potholes using AI and modern web technologies. Users can upload images of potholes, and the system processes, stores, and notifies relevant authorities via email.

---

## 🌟 Features

* 📸 Upload pothole images
* 🤖 AI-based pothole detection
* ☁️ Image storage using Cloudinary
* 🗄️ Data storage using MongoDB
* 📧 Email notifications using Nodemailer
* 🌐 Responsive frontend using Next.js
* ⚙️ Backend API using Flask

---

## 🛠️ Tech Stack

### Frontend

* Next.js (React Framework)
* Tailwind CSS (optional styling)

### Backend

* Flask (Python API)

### Database

* MongoDB (NoSQL database)

### Cloud Services

* Cloudinary (Image storage)
* Nodemailer (Email notifications)

---

## 🔁 Workflow

1. User submits a pothole report from the frontend (Next.js)
2. Data (image + details) is sent to Flask API
3. Flask API:

   * Uploads image to Cloudinary
   * Runs AI model (optional)
   * Stores data in MongoDB
   * Sends confirmation email via Nodemailer
4. Response is sent back to frontend

---

## 📁 Project Structure

```
AI-Pothole-Detection-System/
│
├── frontend/               # Next.js app
│   ├── pages/
│   ├── components/
│   └── utils/
│
├── backend/               # Flask API
│   ├── app.py
│   ├── routes/
│   ├── services/
│   └── models/
│
├── .env                   # Environment variables
├── README.md
```

---

## ⚙️ Installation & Setup

### 1. Clone Repository

```bash
git clone https://github.com/your-username/ai-pothole-detection.git
cd ai-pothole-detection
```

---

### 2. Setup Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

---

### 3. Setup Backend (Flask)

```bash
cd backend
pip install -r requirements.txt
python app.py
```

---

## 🔐 Environment Variables

Create a `.env` file in both frontend and backend:

### Backend `.env`

```
MONGO_URI=your_mongodb_connection
CLOUDINARY_URL=your_cloudinary_url
EMAIL_USER=your_email
EMAIL_PASS=your_password
```

---

## 📧 Email Notification (Nodemailer)

* Sends confirmation email when a complaint is registered
* Ensure:

  * Correct SMTP credentials
  * App password (for Gmail)
  * Email service is enabled

---

## 🧠 Future Improvements

* 📍 Real-time pothole tracking using maps
* 📊 Admin dashboard for analytics
* 🔔 Push notifications
* 🧠 Advanced AI model integration

---

## 🤝 Contributing

Contributions are welcome! Feel free to fork and submit pull requests.

---

## 📜 License

This project is licensed under the MIT License.

---

## 🙌 Acknowledgements

* Cloudinary for image storage
* MongoDB Atlas for database
* Flask & Next.js communities



