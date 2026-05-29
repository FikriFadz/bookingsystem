/* ============================
   js/utils.js
   Shared helpers: navigation, toast, modal, stats
   ============================ */

// ---- View Navigation ----
function showView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

    const view = document.getElementById(`view-${viewId}`);
    if (view) view.classList.add('active');

    const link = document.querySelector(`[data-view="${viewId}"]`);
    if (link) link.classList.add('active');

    // Lazy-load admin data when admin tab is opened
    if (viewId === 'admin') loadAdminData();
}

function setupNavLinks() {
    document.querySelectorAll('[data-view]').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            showView(link.dataset.view);
        });
    });
}

// ---- Toast Notifications ----
let toastTimer;
function showToast(msg, type = 'info') {
    const toast = document.getElementById('toast');
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.className = `toast ${type}`;
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 3500);
}

// ---- Confirmation Modal ----
let _modalCallback = null;
function openModal(title, body, onConfirm) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').textContent = body;
    _modalCallback = onConfirm;
    document.getElementById('modal-overlay').classList.remove('hidden');
    document.getElementById('modal-confirm-btn').onclick = () => {
        closeModal();
        if (_modalCallback) _modalCallback();
    };
}
function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
}

// ---- Stats (Home) ----
async function loadStats() {
    try {
        const res = await API.getStats();
        if (res.success) {
            document.getElementById('stat-total').textContent = res.total ?? 0;
            document.getElementById('stat-today').textContent = res.today ?? 0;
            document.getElementById('stat-available').textContent = res.available ?? '∞';
        }
    } catch { /* silently fail */ }
}

// ---- My Bookings lookup ----
async function lookupBookings() {
    const email = document.getElementById('lookup-email').value.trim();
    if (!email) { showToast('Enter your email first.', 'info'); return; }

    const list = document.getElementById('bookings-list');
    list.innerHTML = `<div style="text-align:center;padding:2rem"><span class="spinner"></span></div>`;

    try {
        const res = await API.getBookingsByEmail(email);
        if (!res.success) throw new Error(res.message);
        if (!res.data || res.data.length === 0) {
            list.innerHTML = `<p class="empty-state">No bookings found for ${escHtml(email)}.</p>`;
            return;
        }
        list.innerHTML = res.data.map(b => `
      <div class="booking-card">
        <span class="booking-card__id">#${escHtml(b.id)}</span>
        <span class="booking-card__service">${escHtml(b.service)}</span>
        <span class="booking-card__meta">📅 ${escHtml(b.date)} at ${escHtml(b.time)}</span>
        ${b.notes ? `<span class="booking-card__meta">${escHtml(b.notes)}</span>` : ''}
        <div class="booking-card__footer">
          <span class="badge badge--${b.status}">${b.status}</span>
          ${b.status !== 'cancelled'
                ? `<button class="btn btn--sm btn--ghost" onclick="cancelMyBooking('${b.id}')">Cancel</button>`
                : ''}
        </div>
      </div>
    `).join('');
    } catch (err) {
        list.innerHTML = `<p class="empty-state">Error: ${escHtml(err.message)}</p>`;
    }
}

async function cancelMyBooking(id) {
    openModal('Cancel Booking', `Cancel booking #${id}?`, async () => {
        try {
            const res = await API.updateBookingStatus(id, 'cancelled');
            if (!res.success) throw new Error(res.message);
            showToast(`Booking #${id} cancelled.`, 'info');
            lookupBookings();
        } catch (err) {
            showToast('Could not cancel: ' + err.message, 'error');
        }
    });
}

// ---- Helpers ----
function escHtml(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function setMinDate() {
    const d = document.getElementById('f-date');
    if (d) d.min = new Date().toISOString().split('T')[0];
}