// admin_audit.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    const tbody = document.getElementById('audit-table-body');
    const pageInfo = document.getElementById('audit-page-info');
    const prevBtn = document.getElementById('audit-prev-page');
    const nextBtn = document.getElementById('audit-next-page');

    let currentPage = 1;
    const itemsPerPage = 10;
    
    function renderTable() {
        const audits = window.Store.listAudit();
        
        // Sort by newest first
        audits.sort((a, b) => new Date(b.at) - new Date(a.at));

        const totalItems = audits.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
        if (currentPage > totalPages) currentPage = totalPages;

        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginatedAudits = audits.slice(startIndex, startIndex + itemsPerPage);

        // Update UI
        if (pageInfo) {
            const endIdx = Math.min(startIndex + itemsPerPage, totalItems);
            pageInfo.textContent = totalItems === 0 ? 'Showing 0 of 0' : `Showing ${startIndex + 1}-${endIdx} of ${totalItems}`;
        }
        if (prevBtn) prevBtn.disabled = currentPage === 1;
        if (nextBtn) nextBtn.disabled = currentPage === totalPages || totalPages === 0;

        if (paginatedAudits.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center py-10 text-muted-foreground">No audit logs found.</td></tr>';
            return;
        }
        
        tbody.innerHTML = paginatedAudits.map(a => `
            <tr class="border-b transition-colors hover:bg-muted/50">
                <td class="p-4 align-middle whitespace-nowrap text-muted-foreground">${new Date(a.at).toLocaleString()}</td>
                <td class="p-4 align-middle text-foreground">${a.actor}</td>
                <td class="p-4 align-middle font-medium">${a.action}</td>
                <td class="p-4 align-middle text-muted-foreground">${a.target || '-'}</td>
            </tr>
        `).join('');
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

    renderTable();
});
