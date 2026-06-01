# Auth App

A full-stack authentication system built with **React**, **Express**, and **MongoDB**.

## Features

- User registration with email verification
- Login with JWT access + refresh tokens (15 min / 7 day TTL)
- Rotating refresh tokens with multi-device support (up to 5 sessions)
- Account lockout after 5 failed login attempts (15 min cooldown)
- Forgot password / password reset via email
- Resend verification email
- Protected routes on the frontend
- Rate limiting, Helmet security headers, bcrypt password hashing

## Tech Stack

| Layer | Stack |
|---|---|
| Frontend | React 18, React Router v6, Vite, Axios |
| Backend | Node.js, Express 4, Mongoose 8 |
| Database | MongoDB |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Email | Nodemailer |
| Security | Helmet, express-rate-limit, express-validator |

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── middleware/   auth.js, rateLimiter.js
│   │   ├── models/       User.js
│   │   ├── routes/       auth.js
│   │   ├── services/     email.js
│   │   ├── utils/        jwt.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/   ProtectedRoute.jsx
    │   ├── context/      AuthContext.jsx
    │   ├── pages/        Login, Register, Dashboard, …
    │   ├── utils/        api.js (axios + auto token refresh)
    │   └── App.jsx
    └── package.json
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or [Atlas](https://www.mongodb.com/atlas))
- An SMTP server or Gmail App Password for emails

### 1. Clone the repo

```bash
git clone https://github.com/nmiz1987/simple-react-app.git
cd simple-react-app
```

### 2. Configure the backend

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/auth_app

JWT_ACCESS_SECRET=replace_with_a_long_random_string
JWT_REFRESH_SECRET=replace_with_another_long_random_string

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password   # https://myaccount.google.com/apppasswords

CLIENT_URL=http://localhost:5173
```

### 3. Install dependencies

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 4. Run

Open two terminals:

```bash
# Terminal 1 — backend (hot-reload)
cd backend && npm run dev

# Terminal 2 — frontend
cd frontend && npm run dev
```

Frontend: [http://localhost:5173](http://localhost:5173)  
API: [http://localhost:5000/api](http://localhost:5000/api)

> The Vite dev server proxies `/api/*` to `localhost:5000`, so no CORS issues in development.

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Create account |
| POST | `/api/auth/login` | — | Login → tokens |
| POST | `/api/auth/refresh` | — | Rotate refresh token |
| POST | `/api/auth/logout` | Bearer | Revoke refresh token |
| GET | `/api/auth/verify-email?token=` | — | Verify email address |
| POST | `/api/auth/resend-verification` | — | Resend verification link |
| POST | `/api/auth/forgot-password` | — | Request password reset |
| POST | `/api/auth/reset-password` | — | Set new password |
| GET | `/api/auth/me` | Bearer | Get current user |

## Security Notes

- Never commit `backend/.env` — it's in `.gitignore`
- Use strong, randomly-generated values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
- In production, run behind HTTPS and set `NODE_ENV=production`
- For Gmail, use an [App Password](https://myaccount.google.com/apppasswords), not your account password

## License

MIT
