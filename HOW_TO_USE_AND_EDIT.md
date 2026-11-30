# The Elite Stay PG — WhatsApp Notification Guide

This project is built to manage PG/Hostel student fees, export PDF/Image reports for the owner, and send personalized WhatsApp fee reminders and updates — without using Google Sheets. All data is securely stored in your **Supabase ("WhatsApp Notification")** database.

---

## 1. How to Start the App Locally
1. Double-click **`START_APP.bat`** in this folder.
2. Your browser will automatically open `http://localhost:3000`.
3. **Default 4-Digit PIN:** `1234`

---

## 2. How to Change Your PIN
* **Inside the App:** Open **History → Change App PIN** and enter your current PIN and new 4-digit PIN.
* **Via Forgot PIN:** Tap **Forgot PIN?** on the lock screen to reset via OTP (`+91 8006234586` when `FAST2SMS_API_KEY` or `TWILIO_*` is added to Vercel) or using your `RECOVERY_CODE` environment variable.
* **Via `.env.local` (Local):** Edit `APP_PIN=1234` in `.env.local` (if you haven't set a custom PIN inside the app yet).

---

## 3. Feature Guide
- **Month Dropdown (Top Right):** Click `📅 December 2026 ⌄` to view and manage Paid/Unpaid records for any month.
- **Fees Tab:**
  - Tap **`+ Add`** to add one student or **Bulk Paste** 50+ students at once.
  - Switch between **Unpaid List** and **Submitted Fees**.
  - Tap **`Mark Paid`** to move a student to Submitted Fees immediately.
  - Use the **Owner Report** card to download or share a dynamic **PDF** or **Image (PNG)** containing Student Name, Phone Number, Room Number, and Monthly Fee (`Both`, `Unpaid`, or `Paid`).
- **Fee Msg Tab:**
  - Write your monthly fee reminder message and click **`Save Message`**. Student names (`{name}`) are automatically inserted.
  - Add a clickable **Form / Payment Link** and keep `Attach Link` checked.
  - Tap **`Custom`** next to any student to give specific students a personalized message while everyone else receives the default template.
  - Tap **`Start WhatsApp Queue`** and use **Search / Jump to Any Student** to quickly message any student without clicking Skip repeatedly.
- **Updates Tab:**
  - Send general announcements or important updates to all students or selected students.
- **History Tab:**
  - View recent WhatsApp activity, switch between **WhatsApp Web** and **Desktop App**, change your PIN, or reset a billing month.

---

## 4. Easy Code Reference
- **PIN & Supabase Environment Variables:** `.env.local`
- **WhatsApp Message Formatting:** `src/lib/whatsapp.js`
- **PDF & Image Export Generator:** `src/lib/exportReport.js`
- **Billing Month Options:** `src/lib/months.js`
- **UI Screens:** `src/components/*.jsx`
- **Backend API Routes:** `src/app/api/...`

---

## 5. Deploying Live on Vercel
1. Import **`DevVarshney121/Whatsapp-Notifcation`** in [Vercel](https://vercel.com) with Framework Preset **`Next.js`**.
2. Add these Environment Variables from your `.env.local` file:
   - `APP_PIN`
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_ADMIN_EMAIL`
   - `SUPABASE_ADMIN_PASSWORD`
   - `OWNER_PHONE` (`918006234586`)
   - Optional for Forgot PIN: `FAST2SMS_API_KEY` (for live SMS OTP) and/or `RECOVERY_CODE`
3. Click **Deploy**. Both `vercel.json` and `.github/workflows/keep-supabase-alive.yml` automatically keep your Supabase database active so it does not pause.
