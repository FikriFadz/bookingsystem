/* ============================
   js/booking.js
   Handles the booking form: validation, slot loading, submission
   ============================ */

const BookingForm = (() => {

    const form = () => document.getElementById('booking-form');
    const submitBtn = () => document.getElementById('submit-btn');
    const status = () => document.getElementById('form-status');

    function init() {
        const f = form();
        if (!f) return;
        f.addEventListener('submit', handleSubmit);
        document.getElementById('f-date').addEventListener('change', onDateChange);
        document.getElementById('f-service').addEventListener('change', onServiceChange);
        setMinDate();
    }

    function setMinDate() {
        const dateInput = document.getElementById('f-date');
        if (dateInput) {
            const today = new Date().toISOString().split('T')[0];
            dateInput.min = today;
        }
    }

    async function onDateChange() {
        const date = document.getElementById('f-date').value;
        const service = document.getElementById('f-service').value;
        if (date && service) await loadSlots(date, service);
    }

    async function onServiceChange() {
        const date = document.getElementById('f-date').value;
        const service = document.getElementById('f-service').value;
        if (date && service) await loadSlots(date, service);
    }

    async function loadSlots(date, service) {
        const timeSelect = document.getElementById('f-time');
        timeSelect.innerHTML = '<option>Loading slots…</option>';
        timeSelect.disabled = true;

        try {
            const res = await API.getAvailableSlots(date, service);
            timeSelect.innerHTML = '';

            if (!res.success || !res.slots || res.slots.length === 0) {
                timeSelect.innerHTML = '<option value="">No slots available</option>';
            } else {
                timeSelect.innerHTML = '<option value="">Select a time…</option>';
                res.slots.forEach(slot => {
                    const opt = document.createElement('option');
                    opt.value = slot;
                    opt.textContent = slot;
                    timeSelect.appendChild(opt);
                });
            }
        } catch {
            timeSelect.innerHTML = '<option value="">Error loading slots</option>';
        } finally {
            timeSelect.disabled = false;
        }
    }

    function validate() {
        const fields = [
            { id: 'f-name', msg: 'Name is required' },
            { id: 'f-email', msg: 'Valid email required', pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
            { id: 'f-service', msg: 'Please select a service' },
            { id: 'f-date', msg: 'Please choose a date' },
            { id: 'f-time', msg: 'Please choose a time slot' },
        ];

        let valid = true;
        fields.forEach(f => {
            const el = document.getElementById(f.id);
            const err = el.parentElement.querySelector('.field-error');
            const val = el.value.trim();

            if (!val || (f.pattern && !f.pattern.test(val))) {
                el.classList.add('invalid');
                if (err) err.textContent = f.msg;
                valid = false;
            } else {
                el.classList.remove('invalid');
                if (err) err.textContent = '';
            }
        });
        return valid;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validate()) return;

        const btn = submitBtn();
        const st = status();
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Booking…';
        st.textContent = '';
        st.className = 'form-status';

        const payload = {
            name: document.getElementById('f-name').value.trim(),
            email: document.getElementById('f-email').value.trim().toLowerCase(),
            phone: document.getElementById('f-phone').value.trim(),
            service: document.getElementById('f-service').value,
            date: document.getElementById('f-date').value,
            time: document.getElementById('f-time').value,
            notes: document.getElementById('f-notes').value.trim(),
            status: 'pending',
            created: new Date().toISOString(),
        };

        try {
            const res = await API.createBooking(payload);
            if (res.success) {
                form().reset();
                st.textContent = `✓ Booking confirmed! Your ID: ${res.id}`;
                st.className = 'form-status success';
                showToast(`Booking #${res.id} confirmed!`, 'success');
                loadStats();
            } else {
                throw new Error(res.message || 'Unknown error');
            }
        } catch (err) {
            st.textContent = '✗ ' + (err.message || 'Failed. Please try again.');
            st.className = 'form-status error';
            showToast('Booking failed. Check your connection.', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Confirm Booking';
        }
    }

    return { init };
})();

// Auto-init on load
document.addEventListener('DOMContentLoaded', () => BookingForm.init());