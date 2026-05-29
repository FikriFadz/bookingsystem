/* ============================
   js/auth.js
   Simple admin password gate (client-side only).
   For production, handle auth in Apps Script.
   ============================ */

const ADMIN_PASSWORD = 'admin123'; // ← change this or validate server-side

let isAdmin = false;

function checkAdminAuth() {
    const stored = sessionStorage.getItem('bookease_admin');
    if (stored === ADMIN_PASSWORD) {
        isAdmin = true;
        return true;
    }
    const pw = prompt('Admin password:');
    if (pw === ADMIN_PASSWORD) {
        sessionStorage.setItem('bookease_admin', pw);
        isAdmin = true;
        return true;
    }
    showToast('Incorrect password.', 'error');
    showView('home');
    return false;
}

// Intercept admin view navigation
document.addEventListener('DOMContentLoaded', () => {
    const adminLink = document.querySelector('[data-view="admin"]');
    if (adminLink) {
        adminLink.addEventListener('click', e => {
            e.stopImmediatePropagation();
            e.preventDefault();
            if (checkAdminAuth()) showView('admin');
        }, true);
    }
});