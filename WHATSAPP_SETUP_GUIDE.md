# Meta WhatsApp Business Cloud API — Production Setup Guide
**Family Health App & Sanctuary Vault Integration**
*Budget: ₹0.00 (Free Meta Developer Tier — 1,000 Free Service Conversations / month)*

---

## 1. Overview
This guide provides the exact steps to connect your Family Health App to the official Meta WhatsApp Business Cloud API.
Once configured, your app will automatically dispatch:
1. **Medication Dosage Reminders** with one-tap taken confirmation.
2. **Acute Emergency Health Passes** with instant 108 / 112 direct dial.
3. **Lab & Vitals Alerts** directly to your verified WhatsApp number.
4. **Real-time Delivery & Read Receipts** (`sent` &rarr; `delivered` &rarr; `read`).

---

## 2. Meta Developer Account Setup (Free)

### Step 1: Register on Meta for Developers
1. Visit [https://developers.facebook.com](https://developers.facebook.com).
2. Click **Log In** in the top right using your personal Facebook credentials.
3. If this is your first time, click **Get Started**, accept the Meta Platform Terms, and complete SMS account verification.

---

### Step 2: Create a Meta App
1. Navigate to **My Apps** &rarr; click the green **Create App** button.
2. Under *"What do you want your app to do?"*, select **Other** &rarr; click **Next**.
3. Under *"Select an app type"*, choose **Business** &rarr; click **Next**.
4. Fill in:
   - **App name:** `Family Health Sanctuary`
   - **App contact email:** Your email address
   - **Business Account:** Select your personal business account or leave as *"No business portfolio selected"* (Meta will auto-create a developer test portfolio for you).
5. Click **Create App** and enter your Facebook password when prompted.

---

### Step 3: Add WhatsApp Product
1. In the App Dashboard screen, scroll down to the **Add products to your app** section.
2. Locate the **WhatsApp** card and click **Set up**.
3. Accept the WhatsApp Cloud API Terms of Service.

---

### Step 4: Obtain API Credentials & Free Test Phone Number
1. In the left navigation sidebar under **WhatsApp**, click **API Setup** (or *Getting Started*).
2. You will see:
   - **Temporary access token:** A 24-hour bearer token (e.g., `EAAG...`).
   - **Phone number ID:** A 15-digit ID (e.g., `105938472910482`).
   - **WhatsApp Business Account ID:** A 15-digit account ID (e.g., `108472910482019`).
3. Under the **"To"** field dropdown:
   - Click **Manage phone number list**.
   - Add your personal WhatsApp phone number with country code (e.g., `+91 98765 43210`).
   - Meta will send a 6-digit verification code to your WhatsApp. Enter the code to verify.
   *(Note: Meta test numbers can only dispatch messages to numbers added to this allowed list).*

---

### Step 5: (Recommended) Generate Permanent System User Access Token
To avoid your 24-hour temporary token expiring:
1. Go to **Business Settings** at [https://business.facebook.com/settings/system-users](https://business.facebook.com/settings/system-users).
2. Click **Add** &rarr; Name: `Family Health System Bot` &rarr; Role: **Admin**.
3. Click **Generate New Token**:
   - Select your App: `Family Health Sanctuary`.
   - Token Expiration: **Never**.
   - Select Permissions:
     - `whatsapp_business_messaging`
     - `whatsapp_business_management`
4. Click **Generate Token** and copy the permanent token.

---

### Step 6: Find Your Meta App Secret (For HMAC SHA-256 Webhooks)
1. In the left sidebar, click **App settings** &rarr; **Basic**.
2. Locate **App secret** &rarr; click **Show** &rarr; copy the string.

---

## 3. Webhook Configuration (Real-Time Delivery & Read Status)

Meta dispatches delivery receipts (`sent`, `delivered`, `read`, `failed`) and incoming messages to your webhook.

1. In the left sidebar, go to **WhatsApp** &rarr; **Configuration**.
2. In the **Webhook** section, click **Edit**:
   - **Callback URL:**
     `https://family-health-app-ashen.vercel.app/api/whatsapp/webhook`
     *(or `https://your-domain.vercel.app/api/whatsapp/webhook`)*
   - **Verify token:**
     Enter any high-entropy secret string, for example: `family_health_verify_token_2026`
3. Click **Verify and save**.
   *(Next.js will respond with HTTP 200 and echo the challenge string).*
4. Next to **Webhook fields**, click **Manage**.
5. Find **`messages`** and click **Subscribe**.

---

## 4. Environment Variables Checklist

Set these environment variables in your Vercel Project Settings (or in `.env.local` for local development):

| Variable Name | Example Value | Description |
| :--- | :--- | :--- |
| `WHATSAPP_ACCESS_TOKEN` | `EAAG...` | Meta Graph API Access Token (Temporary or System User) |
| `WHATSAPP_PHONE_NUMBER_ID` | `105938472910482` | Meta Business Cloud Phone Number ID |
| `WHATSAPP_VERIFY_TOKEN` | `family_health_verify_token_2026` | Webhook verification challenge secret |
| `META_APP_SECRET` | `4b8f9e...` | App Secret used for timing-safe HMAC SHA-256 signature verification |
| `WHATSAPP_API_VERSION` | `v21.0` | Meta Graph API Version (defaults to `v21.0`) |

### In Vercel:
1. Open your project on [vercel.com](https://vercel.com).
2. Navigate to **Settings** &rarr; **Environment Variables**.
3. Add the 5 keys above for **Production**, **Preview**, and **Development**.
4. Redeploy or trigger a fresh build.

---

## 5. Supabase Database Schema Migration

Run the provided migration script in your Supabase SQL Editor:
File: `supabase/migrations/20261106_whatsapp_tables.sql`

This creates:
- `whatsapp_preferences`: User notification consent toggles with RLS.
- `whatsapp_messages`: Audit trail and delivery status logs with RLS.
- `whatsapp_webhook_events`: Raw webhook event payload archive.

---

## 6. End-to-End Verification Walkthrough

1. Open your live application:
   [https://family-health-app-ashen.vercel.app/dashboard/settings/integrations/whatsapp](https://family-health-app-ashen.vercel.app/dashboard/settings/integrations/whatsapp)
2. Verify the **Server Gateway Status** badge shows:
   `Meta Cloud Gateway Active` (pulsing green dot).
3. Check the **Environment Variables & Health Diagnostics** table:
   All variables should show green `Configured` pills.
4. Under **Your Linked WhatsApp Number**:
   - Enter your personal WhatsApp number (must match the number added to Meta's allowed list in Step 4).
   - Click **Send 6-Digit WhatsApp Code**.
   - Check your WhatsApp: you will receive an official verification message with a 6-digit code.
   - Enter the code and click **Confirm & Link WhatsApp**.
5. Click **Send Test Health Alert**:
   - An instant test message will be dispatched to your WhatsApp.
   - The message status will transition from `Dispatched to Meta` to `Delivered` to `Read` in the **Recent WhatsApp Message Activity** log!
6. Visit **Medicines** &rarr; Click any medicine &rarr; Click **Schedule Reminders** &rarr; Click **Send WhatsApp Test** to test automated dose reminders!

---

## 7. Troubleshooting & Meta Error Codes

| Meta Error Code | Cause | Fix |
| :--- | :--- | :--- |
| **131030** | Recipient phone number not in allowed list | Using a test number, the recipient must be verified in Meta Developer Portal &rarr; WhatsApp &rarr; API Setup &rarr; *Manage phone number list*. |
| **190** | Access token expired | Regenerate the token in API Setup or create a permanent System User Token in Business Settings. |
| **100** | Invalid parameter | Ensure phone number is formatted without spaces or leading `+` (e.g. `919876543210`). |
| **403 Webhook Mismatch** | Verify token does not match | Ensure `WHATSAPP_VERIFY_TOKEN` in Vercel matches the token entered in Meta Webhook config. |
| **403 Signature Mismatch** | `x-hub-signature-256` failed | Check that `META_APP_SECRET` matches your App Secret in Meta Developer Basic Settings. |

---

*Family Health App is powered by official Meta Graph API v21.0. Zero paid subscriptions or third-party paid proxies required.*
