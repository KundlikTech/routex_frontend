// queue.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    const sessionRaw = localStorage.getItem('routex_session');
    if (!sessionRaw) return;
    const session = JSON.parse(sessionRaw);

    const tbody = document.getElementById('queue-table-body');
    const pageInfo = document.getElementById('queue-page-info');
    const prevBtn = document.getElementById('queue-prev-page');
    const nextBtn = document.getElementById('queue-next-page');
    const searchInput = document.getElementById('queue-search');
    
    const tabPending = document.getElementById('tab-pending');
    const tabHistory = document.getElementById('tab-history');

    let currentQuery = '';
    let currentTab = 'pending'; // 'pending' or 'history'
    let currentPage = 1;
    const itemsPerPage = 10;

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentQuery = e.target.value.toLowerCase();
            currentPage = 1; // Reset to page 1 on search
            renderQueue();
        });
    }

    if (tabPending && tabHistory) {
        tabPending.addEventListener('click', () => {
            currentTab = 'pending';
            currentPage = 1;
            tabPending.classList.replace('border-transparent', 'border-primary');
            tabPending.classList.replace('text-muted-foreground', 'text-primary');
            tabHistory.classList.replace('border-primary', 'border-transparent');
            tabHistory.classList.replace('text-primary', 'text-muted-foreground');
            renderQueue();
        });

        tabHistory.addEventListener('click', () => {
            currentTab = 'history';
            currentPage = 1;
            tabHistory.classList.replace('border-transparent', 'border-primary');
            tabHistory.classList.replace('text-muted-foreground', 'text-primary');
            tabPending.classList.replace('border-primary', 'border-transparent');
            tabPending.classList.replace('text-primary', 'text-muted-foreground');
            renderQueue();
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                renderQueue();
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            currentPage++;
            renderQueue();
        });
    }

    function renderQueue() {
        let claims = [];

        if (currentTab === 'pending') {
            claims = window.Store.queueForRole(session.user.role);
        } else {
            // History tab: claims the current user has approved/rejected/reverted
            const allClaims = window.Store.listClaims();
            claims = allClaims.filter(c => {
                if (!c.timeline) return false;
                // Check if user has an action in timeline
                return c.timeline.some(t => 
                    t.by === session.user.name && 
                    t.role === session.user.role && 
                    ['Approved', 'Rejected', 'Reverted'].includes(t.action)
                );
            });
            // Sort by latest action first
            claims.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
        }

        if (currentQuery) {
            claims = claims.filter(c =>
                c.id.toLowerCase().includes(currentQuery) ||
                c.employeeName.toLowerCase().includes(currentQuery) ||
                (c.swon && c.swon.toLowerCase().includes(currentQuery)) ||
                c.date.includes(currentQuery)
            );
        }

        // Pagination
        const totalItems = claims.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
        if (currentPage > totalPages) currentPage = totalPages;
        
        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginatedClaims = claims.slice(startIndex, startIndex + itemsPerPage);

        // Update pagination UI
        if (pageInfo) {
            const endIdx = Math.min(startIndex + itemsPerPage, totalItems);
            pageInfo.textContent = totalItems === 0 ? 'Showing 0 of 0' : `Showing ${startIndex + 1}-${endIdx} of ${totalItems}`;
        }
        if (prevBtn) prevBtn.disabled = currentPage === 1;
        if (nextBtn) nextBtn.disabled = currentPage === totalPages || totalPages === 0;

        if (paginatedClaims.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-10 text-muted-foreground">No claims found.</td></tr>`;
            return;
        }

        tbody.innerHTML = paginatedClaims.map(c => {
            const isBreached = new Date(c.slaDueAt).getTime() < Date.now();
            // Duplicate highlight
            const rowBg = c.duplicateFlag 
                ? 'bg-red-50 dark:bg-red-950/30' 
                : (c.assignedTo === session.user.id ? 'bg-blue-50 dark:bg-blue-900/20' : '');

            return `
                <tr class="border-b transition-colors hover:bg-muted/50 cursor-pointer ${rowBg}"
                    onclick="window.location.href='claim_detail.html?id=${c.id}'">
                    <td class="p-4 align-middle font-mono text-xs">
                        <div class="flex items-center gap-2">
                            ${c.duplicateFlag ? '<div class="w-1.5 h-1.5 rounded-full bg-red-500"></div>' : ''}
                            ${c.id}
                        </div>
                    </td>
                    <td class="p-4 align-middle">
                        <div class="font-medium">
                            ${c.employeeName}
                            ${c.assignedTo === session.user.id ? `
                                <span class="ml-2 text-[10px] bg-blue-500 text-white px-2 py-0.5 rounded">
                                    Reassigned to you
                                </span>
                            ` : ''}
                        </div>
                        ${c.duplicateFlag ? `
                            <div class="text-[10px] text-red-600 dark:text-red-400 flex items-center mt-1">
                                Duplicate Flag: ${c.duplicateReason || 'Possible match'}
                            </div>
                        ` : ''}
                    </td>
                    <td class="p-4 align-middle text-muted-foreground">${c.swon || 'SWON-1249'}</td>
                    <td class="p-4 align-middle">${c.date}</td>
                    <td class="p-4 align-middle text-right font-medium">${formatCurrency(c.amount)}</td>
                    <td class="p-4 align-middle">
                        ${currentTab === 'history' ? 
                            `<span class="text-sm text-muted-foreground">${c.status}</span>` :
                            `<div class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${isBreached ? 'border-destructive/50 text-destructive bg-destructive/10' : 'border-primary/50 text-primary'}">
                                ${isBreached ? 'Breached' : new Date(c.slaDueAt).toLocaleString()}
                            </div>`
                        }
                    </td>
                </tr>
            `;
        }).join('');
    }

    renderQueue();

    window.addEventListener('routex:store', (e) => {
        if (e.detail === 'routex_claims') {
            renderQueue();
        }
    });
});