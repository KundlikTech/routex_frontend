// claims.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    const sessionRaw = localStorage.getItem('routex_session');
    if (!sessionRaw) return;
    const session = JSON.parse(sessionRaw);

    const qInput = document.getElementById('filter-q');
    const statusSelect = document.getElementById('filter-status');
    const fromInput = document.getElementById('filter-from');
    const toInput = document.getElementById('filter-to');
    const tbody = document.getElementById('claims-table-body');
    
    // Pagination elements
    const pageInfo = document.getElementById('claims-page-info');
    const prevBtn = document.getElementById('claims-prev-page');
    const nextBtn = document.getElementById('claims-next-page');

    let currentPage = 1;
    const itemsPerPage = 10;

    // Date filters logic
    fromInput.addEventListener('change', () => {
        if (fromInput.value) {
            toInput.min = fromInput.value;
            if (toInput.value && toInput.value < fromInput.value) {
                toInput.value = '';
            }
        }
        currentPage = 1;
        renderTable();
    });

    toInput.addEventListener('change', () => {
        currentPage = 1;
        renderTable();
    });

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
    }

    function getStatusColor(status) {
        switch (status) {
            case "Approved": return "bg-green-500 text-white border-transparent";
            case "Rejected": return "bg-red-500 text-white border-transparent";
            case "Duplicate": return "bg-orange-500 text-white border-transparent";
            case "Supervisor Review": return "bg-yellow-400 text-white border-transparent";
            case "MAC Review": return "bg-orange-400 text-white border-transparent";
            case "Finance Review": return "bg-blue-500 text-white border-transparent";
            case "Draft": return "bg-gray-500 text-white border-transparent";
            case "Paid": return "bg-emerald-600 text-white border-transparent";
            default: return "bg-muted text-muted-foreground border";
        }
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                renderTable();
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            currentPage++;
            renderTable();
        });
    }

    function renderTable() {
        const q = qInput.value.toLowerCase();
        const status = statusSelect.value;
        const from = fromInput.value;
        const to = toInput.value;

        let allClaims = window.Store.listClaims();
        let myClaims = allClaims.filter(c => c.employeeId === session.user.id);

        let filtered = myClaims.filter(c => {
            if (status !== "All" && c.status !== status) return false;
            if (q && ![c.id, c.billNumber, c.fromLocation, c.toLocation, c.purpose].join(" ").toLowerCase().includes(q)) return false;
            if (from && c.date < from) return false;
            if (to && c.date > to) return false;
            return true;
        });

        // Pagination
        const totalItems = filtered.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
        if (currentPage > totalPages) currentPage = totalPages;

        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginatedClaims = filtered.slice(startIndex, startIndex + itemsPerPage);

        // Update UI
        if (pageInfo) {
            const endIdx = Math.min(startIndex + itemsPerPage, totalItems);
            pageInfo.textContent = totalItems === 0 ? 'Showing 0 of 0' : `Showing ${startIndex + 1}-${endIdx} of ${totalItems}`;
        }
        if (prevBtn) prevBtn.disabled = currentPage === 1;
        if (nextBtn) nextBtn.disabled = currentPage === totalPages || totalPages === 0;

        if (paginatedClaims.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-10 text-muted-foreground">No claims match your filters.</td></tr>`;
            return;
        }

        tbody.innerHTML = paginatedClaims.map(c => {
            // Highlight duplicates
            const rowBg = c.duplicateFlag ? 'bg-red-50 dark:bg-red-950/30' : '';
            
            return `
            <tr class="border-b transition-colors hover:bg-muted/50 cursor-pointer ${rowBg}" onclick="window.location.href='claim_detail.html?id=${c.id}'">
                <td class="p-4 align-middle font-mono text-xs">
                    <div class="flex items-center gap-2">
                        ${c.duplicateFlag ? '<div class="w-1.5 h-1.5 rounded-full bg-red-500"></div>' : ''}
                        ${c.id}
                    </div>
                </td>
                <td class="p-4 align-middle">${c.date}</td>
                <td class="p-4 align-middle max-w-[260px] truncate">${c.fromLocation} → ${c.toLocation}</td>
                <td class="p-4 align-middle">${c.mode}</td>
                <td class="p-4 align-middle text-right font-medium">${formatCurrency(c.amount)}</td>
                <td class="p-4 align-middle">
                    <div class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow ${getStatusColor(c.status)}">
                        ${c.status}
                    </div>
                </td>
            </tr>
        `}).join('');
    }

    qInput.addEventListener('input', () => { currentPage = 1; renderTable(); });
    statusSelect.addEventListener('change', () => { currentPage = 1; renderTable(); });

    window.addEventListener('routex:store', (e) => {
        if (e.detail === 'routex_claims') {
            renderTable();
        }
    });

    renderTable();
});