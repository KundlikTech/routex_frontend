// admin_duplicates.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    const tbody = document.getElementById('dup-table-body');
    const pageInfo = document.getElementById('dup-page-info');
    const prevBtn = document.getElementById('dup-prev-page');
    const nextBtn = document.getElementById('dup-next-page');

    let currentPage = 1;
    const itemsPerPage = 10;
    
    function renderTable() {
        const logs = window.Store.listDuplicateLogs();
        
        // Sort by newest first
        logs.sort((a, b) => new Date(b.at) - new Date(a.at));

        const totalItems = logs.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
        if (currentPage > totalPages) currentPage = totalPages;

        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginatedLogs = logs.slice(startIndex, startIndex + itemsPerPage);

        // Update UI
        if (pageInfo) {
            const endIdx = Math.min(startIndex + itemsPerPage, totalItems);
            pageInfo.textContent = totalItems === 0 ? 'Showing 0 of 0' : `Showing ${startIndex + 1}-${endIdx} of ${totalItems}`;
        }
        if (prevBtn) prevBtn.disabled = currentPage === 1;
        if (nextBtn) nextBtn.disabled = currentPage === totalPages || totalPages === 0;

        if (paginatedLogs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center py-10 text-muted-foreground">No duplicate logs found.</td></tr>';
            return;
        }
        
        tbody.innerHTML = paginatedLogs.map(l => `
            <tr class="border-b transition-colors hover:bg-muted/50">
                <td class="p-4 align-middle whitespace-nowrap text-muted-foreground">${new Date(l.at).toLocaleString()}</td>
                <td class="p-4 align-middle"><a href="claim_detail.html?id=${l.claimId}" class="text-primary hover:underline">${l.claimId}</a></td>
                <td class="p-4 align-middle text-foreground">${l.employee}</td>
                <td class="p-4 align-middle text-destructive font-medium">${l.reason}</td>
                <td class="p-4 align-middle"><span class="rounded bg-destructive/10 px-1.5 py-0.5 text-destructive font-semibold text-[10px] uppercase">Flagged</span></td>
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
