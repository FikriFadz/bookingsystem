/* ============================
   js/admin.js
   Admin table: load, filter, update status, delete, export
   ============================ */

let allAdminData = [];

async function loadAdminData() {
    const tbody = document.getElementById('admin-tbody');
    const empty = document.getElementById('admin-empty');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem"><span class="spinner"></span></td></tr>`;

    try {
        const res = await API.getAllBookings();
        if (!res.success) throw new Error(res.message);

        allAdminData = res.data || [];
        renderAdminTable(allAdminData);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="8" class="empty-state">Failed to load: ${err.message}</td></tr>`;
    }
}

function renderAdminTable(data) {
    const tbody = document.getElementById('admin-tbody');
    const empty = document.getElementById('admin-empty');

    if (!data || data.length === 0) {
        tbody.innerHTML = '';
        empty.classList.remove('hidden');
        return;
    }
    empty.classList.add('hidden');

    tbody.innerHTML = data.map(b => `
    <tr>
      <td><span class="table-id">${escHtml(b.id)}</span></td>
      <td>${escHtml(b.name)}</td>
      <td>${escHtml(b.email)}</td>
      <td>${escHtml(b.service)}</td>
      <td>${escHtml(b.date)}</td>
      <td>${escHtml(b.time)}</td>
      <td><span class="badge badge--${b.status}">${b.status}</span></td>
      <td>
        <div class="action-btns">
          ${b.status !== 'confirmed' ? `<button class="btn btn--sm btn--outline" onclick="changeStatus('${b.id}','confirmed')">✓ Confirm</button>` : ''}
          ${b.status !== 'cancelled' ? `<button class="btn btn--sm btn--ghost"   onclick="changeStatus('${b.id}','cancelled')">✗ Cancel</button>` : ''}
          <button class="btn btn--sm btn--danger"   onclick="removeBooking('${b.id}')">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function filterAdminTable(searchVal) {
    const search = (searchVal ?? document.getElementById('admin-search').value).toLowerCase();
    const statusFilter = document.getElementById('admin-filter-status').value;

    const filtered = allAdminData.filter(b => {
        const matchSearch = !search ||
            b.name.toLowerCase().includes(search) ||
            b.email.toLowerCase().includes(search) ||
            b.id.toLowerCase().includes(search);
        const matchStatus = !statusFilter || b.status === statusFilter;
        return matchSearch && matchStatus;
    });

    renderAdminTable(filtered);
}

async function changeStatus(id, newStatus) {
    try {
        const res = await API.updateBookingStatus(id, newStatus);
        if (!res.success) throw new Error(res.message);
        showToast(`Booking ${id} → ${newStatus}`, 'success');
        await loadAdminData();
    } catch (err) {
        showToast('Update failed: ' + err.message, 'error');
    }
}

function removeBooking(id) {
    openModal(
        'Delete Booking',
        `Are you sure you want to permanently delete booking #${id}? This cannot be undone.`,
        async () => {
            try {
                const res = await API.deleteBooking(id);
                if (!res.success) throw new Error(res.message);
                showToast(`Booking #${id} deleted.`, 'info');
                await loadAdminData();
            } catch (err) {
                showToast('Delete failed: ' + err.message, 'error');
            }
        }
    );
}

function exportCSV() {
    if (!allAdminData.length) { showToast('No data to export.', 'info'); return; }

    const headers = ['ID', 'Name', 'Email', 'Phone', 'Service', 'Date', 'Time', 'Status', 'Notes', 'Created'];
    const rows = allAdminData.map(b => [
        b.id, b.name, b.email, b.phone, b.service, b.date, b.time, b.status, b.notes, b.created
    ].map(v => `"${(v || '').toString().replace(/"/g, '""')}"`));

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}