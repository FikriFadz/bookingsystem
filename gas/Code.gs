// ============================================================
//  BookEase — Google Apps Script Backend (Code.gs)
//  Deploy as Web App: Execute as "Me", Access "Anyone"
//
//  Google Sheet structure:
//    Sheet 1: "Bookings"
//      Columns: ID | Name | Email | Phone | Service | Date | Time | Status | Notes | Created
//    Sheet 2: "Settings"
//      A1: daily_max_slots  B1: 10
//      A2: slot_duration    B2: 30  (minutes)
// ============================================================

const SS      = SpreadsheetApp.getActiveSpreadsheet();
const SHEET   = SS.getSheetByName('Bookings')  || SS.insertSheet('Bookings');
const SSHEET  = SS.getSheetByName('Settings')  || SS.insertSheet('Settings');

const HEADERS = ['ID','Name','Email','Phone','Service','Date','Time','Status','Notes','Created'];
const COL     = HEADERS.reduce((m,h,i) => { m[h] = i+1; return m; }, {});

// ---- Ensure headers exist ----
function ensureHeaders() {
  if (SHEET.getLastRow() === 0 || SHEET.getRange(1,1).getValue() !== 'ID') {
    SHEET.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);
    SHEET.setFrozenRows(1);
  }
}

// ---- CORS helper ----
function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---- Router ----
function doGet(e) {
  ensureHeaders();
  const action = e.parameter.action;
  try {
    switch (action) {
      case 'getAllBookings':   return jsonResponse(getAllBookings(e.parameter));
      case 'getBookingsByEmail': return jsonResponse(getBookingsByEmail(e.parameter.email));
      case 'getAvailableSlots':  return jsonResponse(getAvailableSlots(e.parameter.date, e.parameter.service));
      case 'getStats':           return jsonResponse(getStats());
      default: return jsonResponse({ success: false, message: 'Unknown action: ' + action });
    }
  } catch(err) {
    return jsonResponse({ success: false, message: err.message });
  }
}

function doPost(e) {
  ensureHeaders();
  let body;
  try { body = JSON.parse(e.postData.contents); } catch { body = {}; }
  const action = body.action;
  try {
    switch (action) {
      case 'createBooking':   return jsonResponse(createBooking(body));
      case 'updateStatus':    return jsonResponse(updateStatus(body.id, body.status));
      case 'deleteBooking':   return jsonResponse(deleteBooking(body.id));
      default: return jsonResponse({ success: false, message: 'Unknown POST action: ' + action });
    }
  } catch(err) {
    return jsonResponse({ success: false, message: err.message });
  }
}

// ---- CRUD Functions ----

function generateId() {
  return 'BK' + Date.now().toString(36).toUpperCase();
}

function createBooking(data) {
  const id = generateId();
  SHEET.appendRow([
    id,
    data.name    || '',
    data.email   || '',
    data.phone   || '',
    data.service || '',
    data.date    || '',
    data.time    || '',
    data.status  || 'pending',
    data.notes   || '',
    data.created || new Date().toISOString(),
  ]);

  // Optional: send confirmation email
  // sendConfirmationEmail(data.email, data.name, id, data.date, data.time, data.service);

  return { success: true, id };
}

function getAllBookings(params) {
  const rows = getDataRows();
  let data = rows.map(rowToObj);

  if (params.status) data = data.filter(b => b.status === params.status);
  if (params.date)   data = data.filter(b => b.date === params.date);

  // Sort newest first
  data.sort((a, b) => new Date(b.created) - new Date(a.created));
  return { success: true, data };
}

function getBookingsByEmail(email) {
  if (!email) return { success: false, message: 'Email required' };
  const rows = getDataRows();
  const data = rows.map(rowToObj).filter(b => b.email.toLowerCase() === email.toLowerCase());
  return { success: true, data };
}

function getAvailableSlots(date, service) {
  if (!date) return { success: false, message: 'Date required' };

  // All possible slots (9am–5pm, 30-min intervals)
  const allSlots = generateSlots('09:00', '17:00', 30);

  // Find booked slots for this date+service
  const rows = getDataRows().map(rowToObj);
  const booked = rows
    .filter(b => b.date === date && (b.service === service || !service) && b.status !== 'cancelled')
    .map(b => b.time);

  const slots = allSlots.filter(s => !booked.includes(s));
  return { success: true, slots };
}

function updateStatus(id, status) {
  if (!id || !status) return { success: false, message: 'ID and status required' };
  const row = findRowById(id);
  if (!row) return { success: false, message: 'Booking not found' };
  SHEET.getRange(row, COL['Status']).setValue(status);
  return { success: true };
}

function deleteBooking(id) {
  if (!id) return { success: false, message: 'ID required' };
  const row = findRowById(id);
  if (!row) return { success: false, message: 'Booking not found' };
  SHEET.deleteRow(row);
  return { success: true };
}

function getStats() {
  const rows = getDataRows().map(rowToObj);
  const today = new Date().toISOString().split('T')[0];
  const total = rows.length;
  const todayCount = rows.filter(b => b.date === today && b.status !== 'cancelled').length;
  const settings = getSettings();
  const maxDaily = settings.daily_max_slots || 10;
  const available = Math.max(0, maxDaily - todayCount);
  return { success: true, total, today: todayCount, available };
}

// ---- Helpers ----

function getDataRows() {
  const last = SHEET.getLastRow();
  if (last < 2) return [];
  return SHEET.getRange(2, 1, last - 1, HEADERS.length).getValues();
}

function rowToObj(row) {
  return HEADERS.reduce((obj, h, i) => { obj[h.toLowerCase()] = row[i]; return obj; }, {});
}

function findRowById(id) {
  const col = SHEET.getRange(1, COL['ID'], SHEET.getLastRow(), 1).getValues();
  for (let i = 1; i < col.length; i++) {
    if (col[i][0] === id) return i + 1;
  }
  return null;
}

function generateSlots(start, end, intervalMin) {
  const slots = [];
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let current = sh * 60 + sm;
  const endMin = eh * 60 + em;
  while (current < endMin) {
    const h = String(Math.floor(current / 60)).padStart(2, '0');
    const m = String(current % 60).padStart(2, '0');
    slots.push(`${h}:${m}`);
    current += intervalMin;
  }
  return slots;
}

function getSettings() {
  const data = SSHEET.getDataRange().getValues();
  return data.reduce((obj, row) => { if (row[0]) obj[row[0]] = row[1]; return obj; }, {});
}

// ---- Optional: Email confirmation ----
function sendConfirmationEmail(email, name, id, date, time, service) {
  if (!email) return;
  MailApp.sendEmail({
    to: email,
    subject: `Booking Confirmed — #${id}`,
    htmlBody: `
      <p>Hi ${name},</p>
      <p>Your booking has been confirmed:</p>
      <ul>
        <li><strong>Booking ID:</strong> ${id}</li>
        <li><strong>Service:</strong> ${service}</li>
        <li><strong>Date:</strong> ${date}</li>
        <li><strong>Time:</strong> ${time}</li>
      </ul>
      <p>We'll see you then!</p>
    `,
  });
}