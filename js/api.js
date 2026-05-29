/* ============================
   js/api.js
   All calls to your Google Apps Script Web App.
   Replace SCRIPT_URL with your deployed Web App URL.
   ============================ */

const API = (() => {

    // ★ REPLACE THIS with your deployed Apps Script Web App URL
    const SCRIPT_URL = 'https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec';

    /**
     * Generic fetch wrapper.
     * GET  → fetch(url?params)
     * POST → fetch(url, { method:'POST', body: JSON })
     */
    async function request(action, data = null, method = 'GET') {
        try {
            let url = `${SCRIPT_URL}?action=${action}`;
            const options = { method };

            if (method === 'POST') {
                options.headers = { 'Content-Type': 'text/plain' }; // Apps Script requires text/plain for CORS
                options.body = JSON.stringify({ action, ...data });
            } else if (data) {
                const params = new URLSearchParams(data);
                url += `&${params.toString()}`;
            }

            const res = await fetch(url, options);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return await res.json();
        } catch (err) {
            console.error(`[API] ${action} failed:`, err);
            throw err;
        }
    }

    // ---- Public methods ------------------------------------------------

    /** Create a new booking. Returns { success, id, message } */
    function createBooking(bookingData) {
        return request('createBooking', bookingData, 'POST');
    }

    /** Get all bookings (admin). Returns { success, data: [...] } */
    function getAllBookings(filters = {}) {
        return request('getAllBookings', filters);
    }

    /** Get bookings for a specific email */
    function getBookingsByEmail(email) {
        return request('getBookingsByEmail', { email });
    }

    /** Get available time slots for a date + service */
    function getAvailableSlots(date, service) {
        return request('getAvailableSlots', { date, service });
    }

    /** Update booking status (confirm / cancel) */
    function updateBookingStatus(id, status) {
        return request('updateStatus', { id, status }, 'POST');
    }

    /** Delete a booking (admin only) */
    function deleteBooking(id) {
        return request('deleteBooking', { id }, 'POST');
    }

    /** Get stats for homepage */
    function getStats() {
        return request('getStats');
    }

    return {
        createBooking,
        getAllBookings,
        getBookingsByEmail,
        getAvailableSlots,
        updateBookingStatus,
        deleteBooking,
        getStats,
    };

})();