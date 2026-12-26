# 75 Hard Tracker

A private, multi-user web application for tracking the 75 Hard daily discipline protocol across timezones and unit systems. Built with React, TypeScript, Tailwind CSS, and Firebase, and configured for production deployment on Vercel.

---

## Features

- **Daily Protocol Checklist** — Track all six non-negotiable daily rules in a fixed, non-shuffling order: strict diet, two 45-minute workouts (one outdoors), daily water target, 10 pages of non-fiction reading, and a daily progress photo.
- **Auto-Saved Daily Logs** — Focus-safe debounced logging for hydration (with quick-add buttons), calories burned, wake/sleep times, workout details, meal notes, reading takeaways, and daily reflections.
- **Global Timezone & Unit Support** — Automatic device timezone detection (editable in Settings) drives daily dates and evening reminders (8:45 PM and 9:00 PM). Canonical metric storage enables lossless switching between **Metric** (`kg`, `cm`, `L`) and **Imperial** (`lbs`, `ft/in`, `fl oz`).
- **Biometrics & 75-Day Grid** — Captures age, height, starting weight, and estimated body fat percentage at signup. Preserves an immutable Day 1 baseline weight so progress deltas remain accurate after subsequent weigh-ins. Includes a 75-day visual grid with milestone markers at Days 25, 50, and 75, plus an honest restart log.
- **Verified Accounts & Security** — Supports Google Sign-In and Email/Password authentication with strict password requirements (8+ characters, uppercase, lowercase, number, and symbol), password confirmation, self-service password reset, and mandatory email verification before accessing Firestore records.
- **Privacy & Data Ownership** — Built-in Privacy Policy and Terms of Service dialogs (with health disclaimer), one-click JSON data export, and permanent account deletion with re-authentication.
- **Light & Dark Mode** — Class-based dual-theme interface defaulting to Light mode with persistent preference storage and flash-free initial paint.

---

## Security & Privacy Model

- **Strict Account Isolation**: All user records live under `/users/{uid}` in Cloud Firestore and are governed by a default-deny ruleset (`firestore.rules`).
- **Verified Access Only**: Rules enforce `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId`.
- **Schema & Boundary Validation**: Incoming documents are checked for required/allowed keys, numeric biometric bounds, string length limits, immutable `id` and `profile.startingWeight`, bounded history arrays, and action-scoped updates.
- **Local Storage Scope**: Only lightweight UI preferences (theme choice and reminder scheduling flags) are stored in the browser; personal metrics and logs stay in your cloud account.
- **Security Headers**: `vercel.json` sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4 (class-based dark mode), Lucide Icons |
| Typography | Plus Jakarta Sans, DM Sans, JetBrains Mono |
| Auth & Database | Firebase Authentication, Cloud Firestore |
| Time Handling | `date-fns` & `date-fns-tz` (IANA timezones) |
| Server / API | Express (dev server & stateless Vercel `/api/*` routes) |
| Hosting | Vercel |

---

## Local Development

### Prerequisites

- Node.js 18 or higher
- npm
- A Firebase project with **Authentication** (Email/Password and Google providers) and **Cloud Firestore** enabled

### Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your Firebase project values:

   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_FIREBASE_DATABASE_ID=your_database_id
   ```

   > Never commit `.env.local` or private credentials to version control.

3. **Start the development server**

   ```bash
   npm run dev
   ```

   The app runs on `http://localhost:3000`.

### Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Starts the Express + Vite development server |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Removes the `dist/` directory |

To lint Firestore security rules:

```bash
npx eslint firestore.rules
```

---

## Deployment (Vercel)

1. Import this repository into Vercel.
2. Add all `VITE_FIREBASE_*` environment variables in **Project Settings → Environment Variables**.
3. Add your Vercel domain and custom domain to:
   - **Firebase Console → Authentication → Settings → Authorized domains**
   - **Google Cloud Console → APIs & Services → Credentials → Authorized JavaScript origins**
4. Ensure both **Email/Password** and **Google** providers are enabled in Firebase Authentication, and deploy `firestore.rules`.

See [`VERCEL_DEPLOYMENT.md`](./VERCEL_DEPLOYMENT.md) for the complete launch and smoke-test checklist.

---

## Project Structure

```text
├── api/                     # Stateless Vercel serverless API endpoints
├── public/                  # Static assets (favicon, robots.txt)
├── src/
│   ├── components/          # UI views, modals, auth, verification, and settings
│   ├── utils/               # Unit conversions, timezone helpers, password validation
│   ├── App.tsx              # Auth lifecycle, Firestore sync, and routing shell
│   ├── firebase.ts          # Firebase initialization and error helpers
│   ├── index.css            # Tailwind v4 setup and dual-theme design tokens
│   └── types.ts             # Shared TypeScript data models
├── firestore.rules          # Production Firestore security rules
├── firebase-blueprint.json  # Data model schema reference
├── server.ts                # Local Express + Vite server entry point
├── vercel.json              # Security headers, caching, and SPA rewrites
└── VERCEL_DEPLOYMENT.md     # Production launch checklist
```

---

## Health & Legal Notice

75 Hard Tracker is a personal habit-logging tool and does not provide medical, nutritional, or fitness advice. Completing two daily workouts, strict dieting, and high water intake carry physical risks—consult a qualified healthcare professional before starting any intensive program.

## License

Apache-2.0
