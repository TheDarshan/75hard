# Vercel Production Launch Checklist — 75 Hard Tracker

Follow these steps to publish `75 Hard Tracker` cleanly on Vercel tomorrow.

## 1. Environment Variables (Vercel Project Settings)

Add these variables under **Project Settings → Environment Variables** for **Production** (and Preview if desired):

```env
VITE_FIREBASE_API_KEY=<your-firebase-api-key>
VITE_FIREBASE_AUTH_DOMAIN=<your-project-id>.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=<your-project-id>
VITE_FIREBASE_STORAGE_BUCKET=<your-project-id>.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=<your-messaging-sender-id>
VITE_FIREBASE_APP_ID=<your-firebase-app-id>
VITE_FIREBASE_DATABASE_ID=<your-firestore-database-id>
```

> Do not commit `.env.local` or `firebase-applet-config.json` to Git. Both are listed in `.gitignore`.
> If `firebase-applet-config.json` was previously pushed, untrack it from Git with:
> `git rm --cached firebase-applet-config.json && git commit -m "chore: stop tracking firebase config"`

## 2. Firebase & Google Cloud Restrictions

1. **Authorized Domains** (`Firebase Console → Authentication → Settings → Authorized domains`):
   - Add your Vercel domain (e.g. `your-app.vercel.app`) and your custom domain (e.g. `yourdomain.com`) without `https://`.
2. **Email/Password & Google Providers** (`Authentication → Sign-in method`):
   - Ensure both **Email/Password** and **Google** are enabled.
3. **Email Verification Template** (`Authentication → Templates → Email address verification`):
   - Customize the sender name to **75 Hard Tracker** and ensure the action URL points to your production domain if desired.
4. **API Key Restrictions** (`Google Cloud Console → APIs & Services → Credentials`):
   - Because `VITE_FIREBASE_*` values are shipped in browser JavaScript, restrict your Browser API key to your **HTTP referrers** (`https://your-app.vercel.app/*`, `https://yourdomain.com/*`) and restrict allowed APIs to **Identity Toolkit API**, **Token Service API**, and **Cloud Firestore API**.
5. **Google Cloud OAuth Credentials** (`Google Cloud Console → APIs & Services → Credentials`):
   - Add `https://your-app.vercel.app` and `https://yourdomain.com` to **Authorized JavaScript origins**.

## 3. Deploy & Smoke Test

- Push to your connected Git repository or run `vercel --prod`.
- Test on production URL:
  1. Sign up with Email/Password using a weak password (confirm rejection), then a strong password.
  2. Click the verification email link, then **I've verified — Continue**.
  3. Complete onboarding with **Metric** or **Imperial** units and verify your auto-detected timezone.
  4. Toggle **Light / Dark** mode and refresh to confirm persistence.
  5. Log a weight check-in and confirm the delta compares against your immutable starting weight.
  6. Test **Privacy Policy**, **Terms of Service**, **Export Data**, and **Delete Account** with a test account.
