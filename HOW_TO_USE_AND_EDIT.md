# The Elite Stay PG — WhatsApp Notification Guide

Yeh project aapke **PG / Hostel** ke students ko monthly fee reminders aur important updates WhatsApp par bhejne ke liye banaya gaya hai — bina Google Sheet ke, aur poora data **Supabase ("WhatsApp Notification")** database me safe rehta hai.

---

## 1. App Kaise Start Karein?
1. Is folder me **`START_APP.bat`** file par double-click karein.
2. Browser apne aap `http://localhost:3000` par app khol dega.
3. **Default 4-Digit PIN:** `1234` daalein.

---

## 2. PIN Kaise Change Karein?
1. Is folder me `.env.local` file ko Notepad se kholein.
2. `APP_PIN=1234` ki jagah apna naya 4-digit PIN likhein (jaise `APP_PIN=5678`) aur file save karein.
3. App band karke dubara `START_APP.bat` chalayein.

---

## 3. Sabhi Features Kaise Use Karein?
- **Month Dropdown (Upar Right Side):** `📅 December 2026 ⌄` par click karke kisi bhi mahine ka record dekh sakte ho.
- **Fees Tab:**
  - `+ Add` se 1 student add karein ya **Bulk Paste** se 50–100 students ek saath daalein.
  - Har mahine `Unpaid List` aur `Submitted Fees` alag dikhegi.
  - Jaise hi kisi student ki fee aaye, **`Mark Paid`** dabao — wo turant `Submitted Fees` list me chala jayega.
- **Fee Msg Tab:**
  - Apna default fee reminder message likhein aur **`Save Message`** dabao.
  - **Form / Payment Link** me apna form link daalkar `Attach Link` tick rakhein.
  - Agar 50 students me se 10 ko alag message bhejna hai aur baaki 40 ko same, toh un 10 students ke aage **`Custom`** button dabakar unka alag message save kar do!
  - **`Start WhatsApp Queue`** dabao — ek-ek karke sabki chat pre-filled khulegi (2–5 minute me sabko send!).
- **Updates Tab (Important Notices):**
  - All students ya checkbox se sirf kuch selected students ko important notice/link bhejne ke liye alag section.
- **History Tab:**
  - Kis student ko kab message gaya uski history aur **WhatsApp Web vs Desktop App** setting.

---

## 4. Baad Me Code Change Karna Ho Toh Kahan Dekhein?
Code bilkul simple files me divided hai:
- **PIN aur Supabase keys:** `.env.local`
- **WhatsApp message formatting logic:** `src/lib/whatsapp.js`
- **Month list range:** `src/lib/months.js`
- **Fees & Unpaid/Paid screen:** `src/components/FeesTab.jsx`
- **Fee Msg & Updates screen:** `src/components/MessageComposerTab.jsx`
- **WhatsApp Queue screen:** `src/components/QueueModal.jsx`
- **Backend APIs (Database actions):** `src/app/api/...`

---

## 5. Vercel Par Live Kaise Karein?
1. GitHub repository **`DevVarshney121/Whatsapp-Notifcation`** ko [Vercel](https://vercel.com) me **Import** karein.
2. **Environment Variables** section me apni local `.env.local` file se yeh 5 keys copy-paste karein:
   - `APP_PIN`
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_ADMIN_EMAIL`
   - `SUPABASE_ADMIN_PASSWORD`
3. **Deploy** par click karein — aapka mobile-style app live ho jayega!
