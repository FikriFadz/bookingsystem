# BookEase — Booking System

A minimal booking system using **HTML + CSS + JS** for the frontend and **Google Sheets + Google Apps Script** as the serverless backend/database.

---

## Project Structure

```
booking-system/
├── index.html              ← Single-page app shell
├── css/
│   ├── style.css           ← Layout, typography, dark theme
│   └── components.css      ← Forms, tables, badges, cards
├── js/
│   ├── api.js              ← All API calls to Apps Script
│   ├── booking.js          ← Booking form logic + validation
│   ├── admin.js            ← Admin table, filter, export
│   ├── calendar.js         ← Date input helpers
│   ├── auth.js             ← Simple admin password gate
│   └── utils.js            ← Toast, modal, nav, stats
└── gas/
    ├── Code.gs             ← Google Apps Script backend
    └── appsscript.json     ← Apps Script manifest
```

---

## Setup (5 steps)

### 1. Create the Google Sheet

1. Open [Google Sheets](https://sheets.google.com) → New spreadsheet.
2. Rename **Sheet1** → `Bookings`.
3. Add a second sheet named `Settings` with this data:

   | A                | B  |
   |------------------|----|
   | daily_max_slots  | 10 |
   | slot_duration    | 30 |

   The `Bookings` sheet headers are created automatically on first request.

---

### 2. Create the Apps Script Web App

1. In your Google Sheet, go to **Extensions → Apps Script**.
2. Delete any existing code and paste the contents of `gas/Code.gs`.
3. Click the gear icon (⚙) → **Project Settings** → paste the contents of `gas/appsscript.json` under "Script Properties" if needed (or edit `appsscript.json` via Files > appsscript.json directly).
4. Click **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** (or "Anyone with Google account" for private)
5. Click **Deploy** → copy the **Web App URL**.

---

### 3. Connect the frontend

Open `js/api.js` and replace:

```js
const SCRIPT_URL = 'https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec';
```

…with your actual Web App URL.

---

### 4. Set admin password

In `js/auth.js`, change:

```js
const ADMIN_PASSWORD = 'admin123';
```

> ⚠️ This is client-side only. For production, validate passwords server-side in Apps Script.

---

### 5. Open in browser

Just open `index.html` in any browser — no server needed for development.

For production, host on **GitHub Pages**, **Netlify**, or **Vercel** (all free).

---

## Features

| Feature | Description |
|---|---|
| **Booking form** | Validate, pick date + live time slots, submit to Sheets |
| **My Bookings** | Look up by email, cancel bookings |
| **Admin dashboard** | View all, filter, confirm/cancel/delete, export CSV |
| **Stats** | Live counts on homepage |
| **Email confirmation** | Uncomment `sendConfirmationEmail()` in Code.gs |
| **Weekday-only** | Calendar blocks weekends client-side |

---

## API Actions Reference

| Method | Action | Description |
|---|---|---|
| GET | `getStats` | Homepage counters |
| GET | `getAllBookings` | Admin table (optional `?status=`) |
| GET | `getBookingsByEmail` | User's own bookings |
| GET | `getAvailableSlots` | Free slots for date+service |
| POST | `createBooking` | Submit new booking |
| POST | `updateStatus` | Confirm or cancel |
| POST | `deleteBooking` | Hard delete (admin) |

---

## Notes

- Apps Script free tier allows ~20,000 reads/day and ~2,000 writes/day — plenty for small systems.
- Always **create a new deployment** after editing Code.gs (don't just save).
- For CORS to work, Apps Script must be deployed with access **"Anyone"**.