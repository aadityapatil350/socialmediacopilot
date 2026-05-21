# Social Copilot - Complete Setup Guide

This guide walks you through getting **every** API key and credential needed to run Social Copilot. Follow each section in order.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Supabase (Auth + Database + Storage)](#2-supabase)
3. [Google OAuth (for Login)](#3-google-oauth)
4. [Upstash Redis](#4-upstash-redis)
5. [Stripe (Payments)](#5-stripe)
6. [Anthropic / Claude API](#6-anthropic-claude-api)
7. [ElevenLabs (Voice AI)](#7-elevenlabs)
8. [Murf.ai (Indian Voices)](#8-murfai)
9. [Replicate (Image Generation)](#9-replicate)
10. [Creatomate (Video Rendering)](#10-creatomate)
11. [HeyGen (AI Avatars)](#11-heygen)
12. [D-ID (Talking Head Avatars)](#12-d-id)
13. [Instagram / Facebook (Meta)](#13-instagram--facebook-meta)
14. [YouTube / Google](#14-youtube--google)
15. [TikTok](#15-tiktok)
16. [LinkedIn](#16-linkedin)
17. [Twitter / X](#17-twitter--x)
18. [Pinterest](#18-pinterest)
19. [Discord](#19-discord)
20. [Slack](#20-slack)
21. [Generate Encryption Key](#21-generate-encryption-key)
22. [Final .env File](#22-final-env-file)
23. [Run the Project](#23-run-the-project)

---

## 1. Prerequisites

Make sure you have installed:

- **Node.js** v18+ (`node --version`)
- **npm** v9+ (`npm --version`)
- **Git** (`git --version`)

---

## 2. Supabase

Supabase provides your **database (PostgreSQL)**, **authentication**, and **file storage**.

### Create a project

1. Go to **https://supabase.com/dashboard**
2. Sign up or log in
3. Click **"New Project"**
4. Choose an organization (or create one)
5. Set a **project name** (e.g., `social-copilot`)
6. Set a **database password** — **save this password**, you'll need it for DATABASE_URL
7. Choose a **region** closest to your users
8. Click **"Create new project"** and wait ~2 minutes

### Get API keys

1. In your project dashboard, go to **Settings** (gear icon in left sidebar) > **API**
2. Copy these values:

| .env variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | **Project URL** — looks like `https://abcdefgh.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Project API keys** > `anon` `public` key — starts with `eyJ...` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Project API keys** > `service_role` key — click **"Reveal"** to see it. Starts with `eyJ...` |

> **WARNING**: Never expose `SUPABASE_SERVICE_ROLE_KEY` on the client side. It bypasses Row Level Security.

### Get DATABASE_URL

1. Go to **Settings** > **Database**
2. Under **"Connection string"**, click the **URI** tab
3. Copy the connection string. It looks like:
   ```
   postgresql://postgres.[project-ref]:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:5432/postgres
   ```
4. Replace `[YOUR-PASSWORD]` with the database password you set when creating the project
5. Use **port 5432** (Session mode / direct connection)

### Create Storage bucket

1. Go to **Storage** in the left sidebar
2. Click **"New bucket"**
3. Create a bucket called **`media`** (for post media uploads) — set it to **Public**
4. Create another bucket called **`videos`** (for rendered videos) — set it to **Public**

### Enable Google Auth

1. Go to **Authentication** > **Providers** in the left sidebar
2. Find **Google** in the provider list
3. Toggle it **ON**
4. You'll see a field for **Client ID** and **Client Secret** — we'll fill these in the next section
5. **Copy the "Redirect URL"** shown — it looks like:
   ```
   https://[your-project-ref].supabase.co/auth/v1/callback
   ```
   You'll need this for Google Cloud Console

---

## 3. Google OAuth (for Login)

This is for the "Continue with Google" login button.

### Create Google Cloud project

1. Go to **https://console.cloud.google.com/**
2. Click the project dropdown at the top > **"New Project"**
3. Name it `Social Copilot` and click **Create**
4. Select the new project from the dropdown

### Configure OAuth consent screen

1. Go to **APIs & Services** > **OAuth consent screen**
2. Choose **External** user type > click **Create**
3. Fill in:
   - **App name**: `Social Copilot`
   - **User support email**: your email
   - **Developer contact email**: your email
4. Click **Save and Continue**
5. On the **Scopes** screen, click **"Add or remove scopes"**
6. Add these scopes:
   - `openid`
   - `email`
   - `profile`
7. Click **Update** > **Save and Continue**
8. On **Test users**, add your own email
9. Click **Save and Continue** > **Back to Dashboard**

### Create OAuth credentials

1. Go to **APIs & Services** > **Credentials**
2. Click **"+ Create Credentials"** > **"OAuth client ID"**
3. Application type: **Web application**
4. Name: `Social Copilot Web`
5. **Authorized JavaScript origins**: Add:
   - `http://localhost:3000` (for local dev)
   - `https://your-production-domain.com` (when you deploy)
6. **Authorized redirect URIs**: Add the Supabase callback URL from section 2:
   ```
   https://[your-project-ref].supabase.co/auth/v1/callback
   ```
7. Click **Create**
8. Copy the **Client ID** and **Client Secret**

### Paste into Supabase

1. Go back to Supabase > **Authentication** > **Providers** > **Google**
2. Paste the **Client ID** and **Client Secret**
3. Click **Save**

---

## 4. Upstash Redis

Upstash provides **Redis** for rate limiting (REST API) and **BullMQ job queues** (standard Redis protocol).

### Create a database

1. Go to **https://console.upstash.com/** and sign up
2. Click **"Create Database"**
3. Name: `social-copilot`
4. Region: choose closest to your Supabase project
5. Enable **TLS** (recommended)
6. Click **Create**

### Get credentials

On the database detail page, you'll find:

| .env variable | Where to find it |
|---|---|
| `UPSTASH_REDIS_REST_URL` | **REST API** section > **UPSTASH_REDIS_REST_URL** — looks like `https://xxx.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | **REST API** section > **UPSTASH_REDIS_REST_TOKEN** — long string |
| `REDIS_URL` | **Details** section > **Endpoint** — looks like `rediss://default:xxx@xxx.upstash.io:6379`. Copy the full `rediss://...` URL |

> **Note**: The `REDIS_URL` uses `rediss://` (with double s) for TLS. BullMQ supports this format. If you're using a local Redis for development, use `redis://localhost:6379`.

---

## 5. Stripe

Stripe handles **subscription payments** for your Free / Starter / Pro / Agency plans.

### Sign up

1. Go to **https://dashboard.stripe.com/register**
2. Create an account and verify your email

### Get API keys

1. In the Stripe Dashboard, make sure **"Test mode"** is toggled ON (top-right toggle)
2. Go to **Developers** > **API keys** (or visit `https://dashboard.stripe.com/test/apikeys`)

| .env variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | **Publishable key** — starts with `pk_test_...` (visible by default) |
| `STRIPE_SECRET_KEY` | **Secret key** — click **"Reveal test key"** — starts with `sk_test_...` |

### Create subscription products

1. Go to **Product catalog** > click **"+ Add product"**
2. Create 3 products:

| Product name | Price | Currency | Billing |
|---|---|---|---|
| Starter | 499 | INR (₹) | Monthly, Recurring |
| Pro | 999 | INR (₹) | Monthly, Recurring |
| Agency | 2499 | INR (₹) | Monthly, Recurring |

3. After creating each product, click into it
4. Under the **Pricing** section, find the **Price ID** — it looks like `price_1Abc123...`
5. **Copy all 3 Price IDs** — you'll need to update them in `lib/constants.ts`:

```typescript
// lib/constants.ts — update these with your actual Stripe price IDs
STARTER: { posts: 100, autoReplies: 10, videos: 5, priceId: "price_YOUR_STARTER_ID" },
PRO:     { posts: -1, autoReplies: -1, videos: 30, priceId: "price_YOUR_PRO_ID" },
AGENCY:  { posts: -1, autoReplies: -1, videos: -1, priceId: "price_YOUR_AGENCY_ID" },
```

### Set up webhooks (for local development)

1. Install Stripe CLI:
   ```bash
   brew install stripe/stripe-cli/stripe
   ```
2. Log in:
   ```bash
   stripe login
   ```
3. Forward webhooks to your local server:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
4. The CLI will print a **webhook signing secret** starting with `whsec_...` — use this as `STRIPE_WEBHOOK_SECRET`

### Set up webhooks (for production)

1. Go to **Developers** > **Webhooks** > **"+ Add endpoint"**
2. Endpoint URL: `https://your-domain.com/api/webhooks/stripe`
3. Select events: `checkout.session.completed`, `customer.subscription.deleted`, `invoice.payment_failed`
4. Click **"Add endpoint"**
5. Click **"Reveal"** under Signing secret to get `STRIPE_WEBHOOK_SECRET`

---

## 6. Anthropic (Claude API)

Used for **AI content generation** (post writing, auto-reply, video scripts).

1. Go to **https://console.anthropic.com/**
2. Sign up and verify your account
3. Go to **Settings** > **API Keys** (or visit `https://console.anthropic.com/settings/keys`)
4. Click **"Create Key"**
5. Name it `social-copilot`
6. Copy the key — starts with `sk-ant-...`

| .env variable | Value |
|---|---|
| `ANTHROPIC_API_KEY` | `sk-ant-...` |

**Pricing**: Pay per use. Claude Sonnet is ~$3/M input tokens, $15/M output tokens. For a social media tool, expect $5-20/month in API costs.

---

## 7. ElevenLabs

Used for **AI voiceovers** in the video pipeline (international voices).

1. Go to **https://elevenlabs.io/**
2. Sign up for an account
3. Click your profile icon (bottom-left) > **"Profile + API Key"**
4. Or go directly to **https://elevenlabs.io/app/settings/api-keys**
5. Copy your **API Key**

| .env variable | Value |
|---|---|
| `ELEVENLABS_API_KEY` | Your API key from the settings page |

**Pricing tiers** (relevant to your plans):
- **Free**: Limited voices, 10k chars/month
- **Starter** ($5/mo): 30k chars/month — maps to your Starter plan
- **Creator** ($22/mo): 100k chars/month — maps to your Pro plan
- **Pro** ($99/mo): 500k chars/month — maps to your Agency plan

---

## 8. Murf.ai

Used for **Indian English and Hindi voiceovers** (local voices).

1. Go to **https://murf.ai/**
2. Sign up for an account
3. Go to **Account Settings** > **API** (or **Integrations**)
4. Generate an **API Key**

| .env variable | Value |
|---|---|
| `MURF_API_KEY` | Your API key |

**Note**: Murf.ai's API access may require a paid plan (Enterprise). Contact their sales for API access if not visible in the dashboard. The Free tier has limited API access.

---

## 9. Replicate

Used for **AI image generation** (SDXL model) for video visuals.

1. Go to **https://replicate.com/**
2. Sign up with GitHub
3. Go to **https://replicate.com/account/api-tokens**
4. Click **"Create token"**
5. Copy the token — starts with `r8_...`

| .env variable | Value |
|---|---|
| `REPLICATE_API_KEY` | `r8_...` |

**Pricing**: Pay per use. SDXL costs ~$0.0023 per image. Very affordable — generating 100 images costs ~$0.23.

---

## 10. Creatomate

Used for **composing final videos** (combining images, audio, captions).

1. Go to **https://creatomate.com/**
2. Sign up for an account
3. Go to **Account** > **API Settings** (or **Project Settings** > **API**)
4. Copy your **API Key**

| .env variable | Value |
|---|---|
| `CREATOMATE_API_KEY` | Your API key |

**Pricing**:
- **Free**: 5 renders/month (good for testing)
- **Starter** ($19/mo): 400 renders — maps to your Starter plan
- **Pro** ($49/mo): 2000 renders — maps to your Pro plan

---

## 11. HeyGen

Used for **AI avatar videos** (Pro and Agency plans).

1. Go to **https://app.heygen.com/**
2. Sign up for an account
3. Go to **Settings** > **API** (or find it under your profile menu)
4. Copy your **API Key**

| .env variable | Value |
|---|---|
| `HEYGEN_API_KEY` | Your API key |

**Pricing**:
- **Free**: 1 credit (1 minute video)
- **Creator** ($29/mo): 5 credits — maps to your Pro plan
- **Business** ($89/mo): 30 credits — maps to your Agency plan

---

## 12. D-ID

Used for **talking head avatar videos** (Starter and Pro plans).

1. Go to **https://studio.d-id.com/**
2. Sign up for an account
3. Go to **Settings** > **API Key** (or visit **https://studio.d-id.com/account**)
4. Generate and copy your **API Key**

| .env variable | Value |
|---|---|
| `DID_API_KEY` | Your API key (used as Basic auth token) |

**Pricing**:
- **Free trial**: 5 minutes of video
- **Lite** ($5.90/mo): 10 minutes — maps to your Starter plan
- **Pro** ($24/mo): 15 minutes — maps to your Pro plan

---

## 13. Instagram / Facebook (Meta)

Instagram and Facebook share the same Meta developer platform. **One app gives you credentials for both.**

### Create a Meta App

1. Go to **https://developers.facebook.com/**
2. Click **"My Apps"** > **"Create App"**
3. Select **"Business"** type
4. Name: `Social Copilot`
5. Click **Create**

### Get credentials

1. In your app dashboard, go to **Settings** > **Basic**
2. Copy:

| .env variable | Where to find it |
|---|---|
| `FACEBOOK_APP_ID` / `INSTAGRAM_APP_ID` | **App ID** (top of the page) — they share the same ID |
| `FACEBOOK_APP_SECRET` / `INSTAGRAM_APP_SECRET` | **App Secret** — click **"Show"** |

### Add Instagram product

1. In the left sidebar, click **"Add Product"**
2. Find **"Instagram Basic Display"** or **"Instagram Graph API"** and click **"Set Up"**
3. Go to **Instagram** > **Basic Display** > **Settings**
4. Add your **OAuth Redirect URI**:
   ```
   https://your-domain.com/api/connect/instagram/callback
   ```
5. Add a **Deauthorize Callback URL** and **Data Deletion Request URL** (can be placeholder URLs for dev)

### Required permissions (scopes)

- `instagram_basic`
- `instagram_content_publish`
- `pages_show_list`
- `pages_manage_posts`
- `pages_read_engagement`

> **Note**: For going live (beyond test users), you need to submit your app for **App Review** by Meta. During development, add your Facebook/Instagram account as a test user under **Roles** > **Test Users**.

---

## 14. YouTube / Google

### Enable YouTube API

1. Go to **https://console.cloud.google.com/**
2. Select the same project you created for Google OAuth (Section 3)
3. Go to **APIs & Services** > **Library**
4. Search for **"YouTube Data API v3"** and click **Enable**

### Create OAuth credentials

If you already created OAuth credentials for Google login (Section 3), you can **reuse the same Client ID and Secret** — just add the YouTube scopes.

Alternatively, create a separate credential:

1. Go to **APIs & Services** > **Credentials**
2. Click **"+ Create Credentials"** > **"OAuth client ID"**
3. Type: **Web application**
4. Add redirect URI:
   ```
   https://your-domain.com/api/connect/youtube/callback
   ```

| .env variable | Where to find it |
|---|---|
| `YOUTUBE_CLIENT_ID` | **Client ID** from the OAuth credentials |
| `YOUTUBE_CLIENT_SECRET` | **Client secret** from the OAuth credentials |

### Required scopes

- `https://www.googleapis.com/auth/youtube.upload`
- `https://www.googleapis.com/auth/youtube.readonly`

---

## 15. TikTok

1. Go to **https://developers.tiktok.com/**
2. Sign up and create a **new app**
3. Select **"Login Kit"** and **"Content Posting API"**
4. Fill in app details and submit

### Get credentials

1. Go to your app's **"Manage"** page
2. Find:

| .env variable | Where to find it |
|---|---|
| `TIKTOK_CLIENT_KEY` | **Client Key** in the app dashboard |
| `TIKTOK_CLIENT_SECRET` | **Client Secret** in the app dashboard |

3. Under **Login Kit** > **Configure**, add redirect URI:
   ```
   https://your-domain.com/api/connect/tiktok/callback
   ```

### Required scopes

- `user.info.basic`
- `video.publish`
- `video.upload`

> **Note**: TikTok requires app review before going live. Sandbox mode lets you test with your own account.

---

## 16. LinkedIn

1. Go to **https://www.linkedin.com/developers/**
2. Click **"Create app"**
3. Fill in company page (you need a LinkedIn company page), app name, etc.
4. Click **Create**

### Get credentials

1. In your app page, go to the **"Auth"** tab

| .env variable | Where to find it |
|---|---|
| `LINKEDIN_CLIENT_ID` | **Client ID** |
| `LINKEDIN_CLIENT_SECRET` | **Client Secret** — click the eye icon to reveal |

2. Under **"OAuth 2.0 settings"**, add redirect URL:
   ```
   https://your-domain.com/api/connect/linkedin/callback
   ```

### Request access to products

1. Go to the **"Products"** tab
2. Request access to **"Share on LinkedIn"** (for `w_member_social` scope)
3. Request access to **"Sign In with LinkedIn using OpenID Connect"**

### Required scopes

- `w_member_social`
- `r_liteprofile`
- `openid`

---

## 17. Twitter / X

1. Go to **https://developer.x.com/en/portal/dashboard** (or `https://developer.twitter.com/`)
2. Sign up for a developer account (Free tier is fine to start)
3. Create a **new Project** and **new App** within it

### Get credentials

1. In your app settings, go to **"Keys and tokens"**

| .env variable | Where to find it |
|---|---|
| `TWITTER_CLIENT_ID` | Under **"OAuth 2.0 Client ID and Client Secret"** section > **Client ID** |
| `TWITTER_CLIENT_SECRET` | Under **"OAuth 2.0 Client ID and Client Secret"** section > **Client Secret** |

2. Go to **"User authentication settings"** > click **"Set up"**
3. Select **OAuth 2.0**
4. Type of App: **Web App**
5. Callback URI:
   ```
   https://your-domain.com/api/connect/twitter/callback
   ```
6. Website URL: your app's URL

### Required scopes

- `tweet.read`
- `tweet.write`
- `users.read`
- `offline.access`

> **Note**: Free tier allows 1 app with limited API access (1,500 tweets/month). Basic tier ($100/mo) gives more access.

---

## 18. Pinterest

1. Go to **https://developers.pinterest.com/**
2. Log in and click **"My apps"** > **"Create app"**
3. Fill in app name and description

### Get credentials

| .env variable | Where to find it |
|---|---|
| `PINTEREST_APP_ID` | **App ID** on the app details page |
| `PINTEREST_APP_SECRET` | **App Secret** on the app details page |

Add redirect URI:
```
https://your-domain.com/api/connect/pinterest/callback
```

### Required scopes

- `boards:read`
- `pins:read`
- `pins:write`

> **Note**: Pinterest API requires app review for production access. Sandbox mode is available for testing.

---

## 19. Discord

1. Go to **https://discord.com/developers/applications**
2. Click **"New Application"**
3. Name: `Social Copilot`
4. Click **Create**

### Get credentials

1. In the left sidebar, click **"OAuth2"**

| .env variable | Where to find it |
|---|---|
| `DISCORD_CLIENT_ID` | **Client ID** (also visible on the "General Information" page) |
| `DISCORD_CLIENT_SECRET` | **Client Secret** — click **"Reset Secret"** to generate one |

2. Under **"Redirects"**, add:
   ```
   https://your-domain.com/api/connect/discord/callback
   ```

### Set up the Bot

1. Go to **"Bot"** in the left sidebar
2. Click **"Add Bot"**
3. Enable **"Message Content Intent"** under Privileged Gateway Intents
4. Copy the **Bot Token** (used for posting messages)

### Required scopes

- `bot` (with `Send Messages` permission)
- `messages.read`

---

## 20. Slack

1. Go to **https://api.slack.com/apps**
2. Click **"Create New App"** > **"From scratch"**
3. Name: `Social Copilot`
4. Select your workspace
5. Click **Create**

### Get credentials

1. Go to **"Basic Information"** in the sidebar

| .env variable | Where to find it |
|---|---|
| `SLACK_CLIENT_ID` | Under **"App Credentials"** > **Client ID** |
| `SLACK_CLIENT_SECRET` | Under **"App Credentials"** > **Client Secret** |

2. Go to **"OAuth & Permissions"**
3. Under **"Redirect URLs"**, add:
   ```
   https://your-domain.com/api/connect/slack/callback
   ```
4. Under **"Scopes"** > **"Bot Token Scopes"**, add:
   - `chat:write`
   - `channels:read`

---

## 21. Generate Encryption Key

The `TOKEN_ENCRYPTION_KEY` is a 32-byte (64-character hex) key used for encrypting social media tokens in the database.

Generate one by running this command in your terminal:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output and use it as `TOKEN_ENCRYPTION_KEY`.

---

## 22. Final .env File

Create a `.env` file in your project root with all the values you've collected:

```env
# =============================================
# SUPABASE
# =============================================
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...your-anon-key
SUPABASE_SERVICE_ROLE_KEY=eyJ...your-service-role-key

# =============================================
# DATABASE
# =============================================
DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres

# =============================================
# REDIS (Upstash)
# =============================================
UPSTASH_REDIS_REST_URL=https://your-db.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-rest-token
REDIS_URL=rediss://default:your-password@your-db.upstash.io:6379

# =============================================
# STRIPE
# =============================================
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# =============================================
# AI
# =============================================
ANTHROPIC_API_KEY=sk-ant-...

# =============================================
# VIDEO SERVICES
# =============================================
ELEVENLABS_API_KEY=your-elevenlabs-key
MURF_API_KEY=your-murf-key
REPLICATE_API_KEY=r8_...
CREATOMATE_API_KEY=your-creatomate-key
HEYGEN_API_KEY=your-heygen-key
DID_API_KEY=your-did-key

# =============================================
# SOCIAL PLATFORMS
# =============================================
INSTAGRAM_APP_ID=your-meta-app-id
INSTAGRAM_APP_SECRET=your-meta-app-secret
YOUTUBE_CLIENT_ID=your-google-client-id
YOUTUBE_CLIENT_SECRET=your-google-client-secret
TIKTOK_CLIENT_KEY=your-tiktok-client-key
TIKTOK_CLIENT_SECRET=your-tiktok-client-secret
LINKEDIN_CLIENT_ID=your-linkedin-client-id
LINKEDIN_CLIENT_SECRET=your-linkedin-client-secret
TWITTER_CLIENT_ID=your-twitter-client-id
TWITTER_CLIENT_SECRET=your-twitter-client-secret
FACEBOOK_APP_ID=your-meta-app-id
FACEBOOK_APP_SECRET=your-meta-app-secret
PINTEREST_APP_ID=your-pinterest-app-id
PINTEREST_APP_SECRET=your-pinterest-app-secret
DISCORD_CLIENT_ID=your-discord-client-id
DISCORD_CLIENT_SECRET=your-discord-client-secret
SLACK_CLIENT_ID=your-slack-client-id
SLACK_CLIENT_SECRET=your-slack-client-secret

# =============================================
# APP
# =============================================
NEXTAUTH_URL=http://localhost:3000
TOKEN_ENCRYPTION_KEY=your-64-char-hex-key
```

---

## 23. Run the Project

### Step 1: Install dependencies
```bash
npm install
```

### Step 2: Generate Prisma client
```bash
npx prisma generate
```

### Step 3: Push database schema to Supabase
```bash
npx prisma db push
```

This creates all tables (User, SocialAccount, Post, AutoReply, VideoSeries, VideoEpisode) in your Supabase PostgreSQL database.

### Step 4: Update Stripe Price IDs

Open `lib/constants.ts` and replace the placeholder price IDs with your actual Stripe price IDs from Section 5:

```typescript
STARTER: { posts: 100, autoReplies: 10, videos: 5, priceId: "price_YOUR_ACTUAL_STARTER_ID" },
PRO:     { posts: -1, autoReplies: -1, videos: 30, priceId: "price_YOUR_ACTUAL_PRO_ID" },
AGENCY:  { posts: -1, autoReplies: -1, videos: -1, priceId: "price_YOUR_ACTUAL_AGENCY_ID" },
```

### Step 5: Start the development server
```bash
npm run dev
```

Visit **http://localhost:3000** — you should see the landing page.

### Step 6: Start the BullMQ workers (separate terminal)
```bash
npm run workers
```

This starts the background job processors for post scheduling, comment auto-replies, and video generation.

### Step 7: Start Stripe webhook forwarding (separate terminal)
```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

---

## Minimum Viable Setup (Get Running Fast)

If you want to get the app running quickly without all 9 social platforms, here's the **minimum** you need:

| Service | Required? | Why |
|---|---|---|
| Supabase | **YES** | Database + Auth + Storage |
| Google OAuth | **YES** | Login won't work without it |
| Upstash Redis | **YES** | Rate limiting + job queues |
| Stripe | **YES** | Billing page needs it (but app works without payments) |
| Anthropic | **YES** | AI features (post gen, video scripts, auto-reply) |
| Encryption Key | **YES** | Token storage will crash without it |
| ElevenLabs | Optional | Only needed for video voiceovers |
| Replicate | Optional | Only needed for video image generation |
| Creatomate | Optional | Only needed for video composition |
| HeyGen / D-ID | Optional | Only needed for avatar videos |
| Murf.ai | Optional | Only needed for Indian voices |
| Social Platforms | Optional | Connect them one by one as needed |

**To get started, focus on**: Supabase + Google OAuth + Upstash + Anthropic + Encryption Key. That gives you a working app with dashboard, post composer, calendar, and AI content generation.

---

## Troubleshooting

### "Invalid API key" errors
- Double-check you copied the full key (no trailing spaces)
- Make sure you're using **test mode** keys for Stripe (not live)

### Google OAuth redirect fails
- Verify the redirect URI in Google Console **exactly** matches the Supabase callback URL
- Make sure your email is added as a **test user** in the OAuth consent screen

### Prisma migration fails
- Check your `DATABASE_URL` is correct and the password is URL-encoded (special chars like `@`, `#` need encoding)
- Make sure the Supabase project is fully provisioned (wait 2 min after creation)

### BullMQ workers won't start
- Ensure `REDIS_URL` uses the correct format (`rediss://` for Upstash TLS)
- Check that the Upstash database allows connections from your IP

### "Rate limit" errors in development
- The rate limiter uses Upstash Redis. If you're hitting limits during dev, you can temporarily increase the limit in `lib/middleware/rateLimit.ts`

---

## Cost Estimate (Monthly)

For a small/indie deployment:

| Service | Cost |
|---|---|
| Supabase | Free tier (500MB DB, 1GB storage) |
| Upstash Redis | Free tier (10k commands/day) |
| Stripe | 2.9% + 30c per transaction |
| Anthropic (Claude) | ~$5-20 depending on usage |
| ElevenLabs | $5-22/mo depending on plan |
| Replicate | ~$0.50/mo for light image gen |
| Creatomate | $19-49/mo |
| HeyGen | $29/mo (if using avatars) |
| D-ID | $6-24/mo (if using talking heads) |
| Vercel (hosting) | Free tier for hobby |
| **Total (minimal)** | **~$5-10/mo** (no video features) |
| **Total (full video)** | **~$80-150/mo** |
