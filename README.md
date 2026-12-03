# SmartLearn – Learning Management System (LMS)

SmartLearn is a full-stack Learning Management System built with **React**, **Tailwind CSS**, **Chart.js**, **Lucide Icons**, **Node.js / Express**, and **MongoDB (Mongoose)**. It supports three distinct role-based experiences (**Student**, **Instructor**, and **Admin**), JWT authentication, video lessons, downloadable PDF study guides, timed multiple-choice quizzes, assignment grading, and automated PDF certificate generation.

---

## Tech Stack

- **Frontend:** React 18, Vite, React Router v6, Tailwind CSS (Light & Dark Mode), Lucide Icons, Chart.js (`react-chartjs-2`), Axios
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, Multer (file uploads), PDFKit (PDF certificates & study guides), Helmet, Morgan
- **Database:** MongoDB (supports external MongoDB / MongoDB Atlas via `MONGO_URI` and automatically falls back to an embedded persistent `wiredTiger` MongoDB instance via `mongodb-memory-server` if no local `mongod` service is running)

---

## Folder Structure

```text
d:\Lms
├── package.json                  # Root monorepo scripts (dev, build, start, seed, test:api)
├── README.md
├── backend/
│   ├── .env                      # Backend environment config
│   ├── .env.example              # Template env config
│   ├── package.json
│   ├── uploads/                  # Uploaded thumbnails, videos, PDFs, submissions, avatars
│   └── src/
│       ├── app.js                # Express app, middleware, static uploads, API routes
│       ├── server.js             # Entry point (connects DB, auto-seeds if empty, starts HTTP server)
│       ├── seed.js               # Database seeder (users, categories, courses, lessons, quizzes, etc.)
│       ├── test-api.js           # Automated end-to-end API verification suite
│       ├── config/db.js          # MongoDB connection + embedded MongoDB fallback
│       ├── middleware/           # auth.js, upload.js, validate.js, errorHandler.js
│       ├── models/               # 11 Mongoose schemas (User, Course, Category, Lesson, Enrollment, ...)
│       ├── controllers/          # Route controllers
│       ├── routes/               # Express route definitions
│       └── utils/                # pdfGenerator.js, progressHelper.js
└── frontend/
    ├── index.html
    ├── tailwind.config.js
    ├── vite.config.js            # Proxies /api & /uploads to http://localhost:5000
    └── src/
        ├── App.jsx               # All 16 routes & role-based guards
        ├── index.css             # Tailwind base + component utilities
        ├── services/api.js       # Axios client + PDF blob downloader
        ├── context/              # AuthContext, ThemeContext, ToastContext
        ├── components/           # Layout (Sidebar, Topbar, AppLayout), Common UI, Chart.js widgets
        └── pages/                # All 16 application pages
```

---

## Seeded Demo Accounts

When the database is empty on first startup (or after running `npm run seed`), SmartLearn automatically seeds realistic courses, lessons, PDF study guides, assignments, quizzes, enrollments, and a completed certificate:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@smartlearn.edu` | `Admin@123` |
| **Instructor** | `sarah.chen@smartlearn.edu` | `Instructor@123` |
| **Instructor 2** | `marcus.reed@smartlearn.edu` | `Instructor@123` |
| **Student** | `alex.rivera@smartlearn.edu` | `Student@123` |
| **Student 2** | `priya.patel@smartlearn.edu` | `Student@123` |

---

## Running Locally

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment (Optional)
Edit `backend/.env` if you want to connect to your own MongoDB or MongoDB Atlas cluster:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/smartlearn
USE_EMBEDDED_MONGO=true
JWT_SECRET=smartlearn_super_secret_jwt_key_change_in_production_2026
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```
> **Note:** If you do not have MongoDB Community Server installed locally, keep `USE_EMBEDDED_MONGO=true`. SmartLearn automatically starts an embedded MongoDB server with persistent storage in `backend/.mongodb-data`.

### 3. Start Development Servers (Frontend + Backend)
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api`

### 4. Re-seed Database (Optional)
```bash
npm run seed
```

### 5. Run Automated E2E API Verification
With the backend server running on port `5000`:
```bash
npm run test:api
```

### 6. Production Build & Single-Server Start
```bash
npm run build
NODE_ENV=production npm start
```
In production mode, Express serves both the REST API (`/api/*`) and the compiled React application (`frontend/dist`) on port `5000`.

---

## Deploying Online

### Option A: Single-Service Deployment (Render / Railway / Fly.io)
1. Provision a free **MongoDB Atlas** cluster and copy its connection string (`mongodb+srv://...`).
2. Deploy the `d:\Lms` repository to **Render** or **Railway** as a Node.js Web Service:
   - **Build Command:** `npm run install:all && npm run build`
   - **Start Command:** `npm start`
   - **Environment Variables:**
     - `NODE_ENV=production`
     - `MONGO_URI=<your-mongodb-atlas-uri>`
     - `USE_EMBEDDED_MONGO=false`
     - `JWT_SECRET=<strong-random-64-char-secret>`
     - `CLIENT_URL=https://your-app-domain.onrender.com`
3. Attach a persistent disk mounted at `backend/uploads` if storing uploaded files on disk (or swap Multer storage to S3/Cloudinary for stateless scaling).

### Option B: Split Frontend (Vercel/Netlify) + Backend (Render/Railway)
1. Deploy `backend/` to Render or Railway with `MONGO_URI`, `USE_EMBEDDED_MONGO=false`, `JWT_SECRET`, and `CLIENT_URL=https://your-frontend.vercel.app`.
2. Deploy `frontend/` to Vercel or Netlify (`npm run build`, output directory `dist`) and configure API rewrites/proxy for `/api/*` and `/uploads/*` to your backend URL.
