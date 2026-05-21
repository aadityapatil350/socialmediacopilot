# Instagram & Facebook Setup Guide

---

## Prerequisites

- A **Facebook account**
- An **Instagram account** switched to **Business or Creator** (not personal)
- A **Facebook Page** (required by Meta API — takes 2 min to create)

---

## Step 1 — Switch Instagram to Business/Creator Account

1. Open Instagram app on your phone
2. Go to your profile → **Settings** (☰) → **Account**
3. Tap **"Switch to Professional Account"**
4. Choose **Creator** or **Business**
5. Done

---

## Step 2 — Create a Facebook Page (if you don't have one)

1. Go to **facebook.com/pages/create**
2. Choose **Business or Brand**
3. Give it any name (e.g. "Social Copilot Test")
4. Click **Create Page**

---

## Step 3 — Link Instagram to your Facebook Page

1. Go to your Facebook Page → **Settings** → **Linked Accounts** (or **Instagram**)
2. Click **Connect Account** → log in with your Instagram credentials
3. Done — Instagram is now linked to your Facebook Page

---

## Step 4 — Create a Meta Developer App

1. Go to **https://developers.facebook.com/apps/**
2. Click **"Create App"**
3. Select **"Other"** → click Next
4. Select **"Business"** → click Next
5. Fill in:
   - **App name**: `Social Copilot`
   - **App contact email**: your email
6. Click **"Create app"**

---

## Step 5 — Get App ID and App Secret

1. In your app dashboard → **Settings** → **Basic** (left sidebar)
2. Copy:
   - **App ID** → this is your `INSTAGRAM_APP_ID` and `FACEBOOK_APP_ID`
   - **App Secret** → click **"Show"** → this is your `INSTAGRAM_APP_SECRET` and `FACEBOOK_APP_SECRET`

**Paste both here and I'll add them to .env automatically.**

---

## Step 6 — Add Instagram Graph API Product

1. In your app dashboard → left sidebar → **"Add Product"**
2. Find **"Instagram Graph API"** → click **"Set up"**
3. Done — no extra config needed here yet

---

## Step 7 — Set OAuth Redirect URL

1. In your app dashboard → left sidebar → **Facebook Login** → **Settings**
   (if Facebook Login is not there, go to Add Product → Facebook Login → Set up → Web)
2. Under **"Valid OAuth Redirect URIs"** add:
   ```
   https://comma-appendage-deacon.ngrok-free.dev/api/connect/instagram/callback
   https://comma-appendage-deacon.ngrok-free.dev/api/connect/facebook/callback
   ```
3. Click **Save Changes**

---

## Step 8 — Add Yourself as a Test User

Since the app is in Development mode, only test users can connect.

1. App dashboard → **App Roles** → **Roles** (left sidebar)
2. Click **"Add Testers"**
3. Enter your **Facebook username** → Submit
4. Go to **facebook.com/notifications** → accept the tester invite

---

## Step 9 — Add .env Keys

Once you have the App ID and App Secret from Step 5, paste them here and I'll add them directly to `.env`.

The keys needed are:
```
INSTAGRAM_APP_ID=your-app-id
INSTAGRAM_APP_SECRET=your-app-secret
FACEBOOK_APP_ID=your-app-id        ← same as Instagram
FACEBOOK_APP_SECRET=your-app-secret ← same as Instagram
```

---

## Step 10 — Connect in the App

1. Go to `https://comma-appendage-deacon.ngrok-free.dev/dashboard/settings/connections`
2. Click **"Connect Instagram"**
3. Log in with Facebook → authorize the app
4. Done — Instagram will show as Connected

---

## Troubleshooting

| Error | Fix |
|---|---|
| "No Instagram business account linked" | Make sure Instagram is linked to a Facebook Page (Step 3) |
| "Invalid OAuth redirect URI" | Double check the callback URL in Step 7 matches exactly |
| "User not a tester" | Complete Step 8 — accept the tester invite |
| Instagram shows connected but posts fail | Make sure account is Business/Creator not Personal (Step 1) |

---

## What credentials to paste here

Just these two from **Step 5**:
- **App ID** (looks like: `123456789012345`)
- **App Secret** (looks like: `abc123def456...` — 32 chars)
