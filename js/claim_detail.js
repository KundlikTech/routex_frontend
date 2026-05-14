// claim_detail.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    const sessionRaw = localStorage.getItem('routex_session');
    if (!sessionRaw) return;
    const session = JSON.parse(sessionRaw);

    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');

    const loadingMsg = document.getElementById('loading-msg');
    const contentContainer = document.getElementById('content');

    if (!id) {
        loadingMsg.textContent = "No claim ID provided.";
        return;
    }

    const STAGE_ROLE = {
        "Supervisor Review": "supervisor",
        "MAC Review": "mac_approver",
        "Finance Review": "finance_approver",
    };

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
    }

    // ------------------meet changes----------------------
    function getStatusColor(status) {
        switch (status) {
            case "Approved":
                return "bg-green-500 text-white border-transparent";

            case "Rejected":
                return "bg-red-500 text-white border-transparent";

            case "Duplicate":
                return "bg-orange-500 text-white border-transparent";

            case "Supervisor Review":
                return "bg-yellow-400 text-white border-transparent";

            case "MAC Review":
                return "bg-orange-400 text-white border-transparent";

            case "Finance Review":
                return "bg-blue-500 text-white border-transparent";

            case "Draft":
                return "bg-gray-500 text-white border-transparent";

            case "Reverted":
                return "bg-amber-500 text-white border-transparent";

            case "Paid":
                return "bg-emerald-600 text-white border-transparent";

            default:
                return "bg-muted text-muted-foreground border";
        }
    }


    function renderClaim() {
        const claim = window.Store.getClaim(id);
            if (claim.assignedTo === session.user.id) {
            const badge = document.getElementById('status-badge');
            badge.textContent += " • Reassigned to you";
    }
        if (!claim) {
            loadingMsg.textContent = "Claim not found.";
            return;
        }

        loadingMsg.classList.add('hidden');
        contentContainer.classList.remove('hidden');

        // Header
        document.getElementById('claim-id').textContent = claim.id;
        document.getElementById('claim-submitted-date').textContent = `Submitted ${new Date(claim.submittedAt).toLocaleString()}`;

        const badge = document.getElementById('status-badge');
        badge.textContent = claim.duplicateFlag
            ? "Duplicate"
            : claim.status;

        badge.className = `inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow ${getStatusColor(claim.duplicateFlag ? "Duplicate" : claim.status)
            }`;

        badge.className = `inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow ${getStatusColor(claim.status)}`;

        // SLA
        const slaEl = document.getElementById('sla-countdown');
        if (!["Approved", "Rejected", "Paid"].includes(claim.status) && claim.slaDueAt) {
            slaEl.classList.remove('hidden');
            const diff = new Date(claim.slaDueAt).getTime() - Date.now();
            if (diff > 0) {
                const hrs = Math.floor(diff / 3600000);
                slaEl.textContent = `${hrs}h remaining`;
                slaEl.classList.add('border-primary/50', 'text-primary');
            } else {
                slaEl.textContent = "SLA Breached";
                slaEl.classList.add('border-destructive/50', 'text-destructive', 'bg-destructive/10');
            }
        } else {
            slaEl.classList.add('hidden');
        }

        // Info Grid
        const grid = document.getElementById('claim-info-grid');
        grid.innerHTML = `
            <div><div class="text-xs text-muted-foreground">Employee</div><div class="font-medium">${claim.employeeName}</div></div>
            <div><div class="text-xs text-muted-foreground">Date</div><div class="font-medium">${claim.date}</div></div>
            <div><div class="text-xs text-muted-foreground">From</div><div class="font-medium">${claim.fromLocation}</div></div>
            <div><div class="text-xs text-muted-foreground">To</div><div class="font-medium">${claim.toLocation}</div></div>
            <div><div class="text-xs text-muted-foreground">Mode</div><div class="font-medium">${claim.mode}</div></div>
            <div><div class="text-xs text-muted-foreground">Bill #</div><div class="font-medium">${claim.billNumber}</div></div>
            <div><div class="text-xs text-muted-foreground">Amount</div><div class="font-medium">${formatCurrency(claim.amount)}</div></div>
            <div><div class="text-xs text-muted-foreground">Purpose</div><div class="font-medium">${claim.purpose}</div></div>
        `;

        if (claim.duplicateFlag) {
            document.getElementById('duplicate-warning').classList.remove('hidden');
            document.getElementById('duplicate-reason').textContent = claim.duplicateReason;
        }

        // Attachments
        const attachmentsList = document.getElementById('attachments-list');
        if (!claim.attachments || claim.attachments.length === 0) {
            attachmentsList.innerHTML = `<p class="text-sm text-muted-foreground col-span-2">No attachments.</p>`;
        } else {
            attachmentsList.innerHTML = claim.attachments.map(a => {
                const isImg = a.type.startsWith("image/");
                const icon = isImg
                    ? `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-image text-info"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>`
                    : `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-file-text text-destructive"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>`;
                return `
                    <li class="border rounded-md p-3 flex items-center gap-3">
                        ${icon}
                        <div class="flex-1 min-w-0">
                            <div class="text-sm font-medium truncate">${a.name}</div>
                            <div class="text-xs text-muted-foreground">${Math.round(a.size / 1024)} KB</div>
                        </div>
                        ${a.dataUrl ? `<a href="${a.dataUrl}" target="_blank" class="text-xs underline text-primary">Open</a>` : ''}
                    </li>
                `;
            }).join('');
        }

        // Timeline
        const timelineEl = document.getElementById('timeline');
        timelineEl.innerHTML = claim.timeline.map(ev => `
            <div class="relative flex gap-4 timeline-item">
                <div class="absolute left-[11px] top-7 bottom-[-20px] w-px bg-border timeline-line"></div>
                <div class="relative mt-1.5 h-6 w-6 rounded-full border-2 border-background bg-muted flex items-center justify-center ring-4 ring-background z-10 shrink-0">
                    <div class="h-2 w-2 rounded-full bg-primary"></div>
                </div>
                <div class="flex-1 pb-4">
                    <div class="flex items-center justify-between">
                        <p class="text-sm font-medium">${ev.action}</p>
                        <time class="text-xs text-muted-foreground">${new Date(ev.at).toLocaleString()}</time>
                    </div>
                    <div class="text-sm text-muted-foreground mt-1">
                        By ${ev.by} <span class="uppercase text-[10px] bg-muted px-1.5 py-0.5 rounded ml-1">${ev.role.replace('_', ' ')}</span>
                    </div>
                    ${ev.comment ? `<div class="mt-2 text-sm bg-muted/50 p-2 rounded-md">${ev.comment}</div>` : ''}
                </div>
            </div>
        `).join('');

        // Actions
        const canDecide = STAGE_ROLE[claim.status] === session.user.role;
        const isSupervisorStage = claim.status === "Supervisor Review" && session.user.role === "supervisor";
        const isMacStage = claim.status === "MAC Review" && session.user.role === "mac_approver";
        const actionsContainer = document.getElementById('action-buttons');

        if ((claim.status === "Draft" || claim.status === "Reverted") && claim.employeeId === session.user.id) { document.getElementById("edit-action-box").classList.remove("hidden"); document.getElementById("edit-action-box").innerHTML = `<button type="button" onclick="window.location.href='claims_new.html?id=${id}'" class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-edit mr-2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> ${claim.status === "Reverted" ? "Edit &amp; Resubmit" : "Edit Draft"}</button>`; } else if (canDecide) {
            // changes here 
            const transferBtnHtml = isSupervisorStage ? `
    <button 
        type="button" 
        id="btn-transfer" 
        class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground h-10 px-3 sm:px-4 py-2"
    >
        <svg xmlns="http://www.w3.org/2000/svg" 
            width="16" 
            height="16" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            stroke-width="2" 
            stroke-linecap="round" 
            stroke-linejoin="round" 
            class="lucide lucide-arrow-right-left mr-1.5">
            <path d="m16 3 4 4-4 4"/>
            <path d="M20 7H4"/>
            <path d="m8 21-4-4 4-4"/>
            <path d="M4 17h16"/>
        </svg>
        <span class="hidden sm:inline">Reassign</span>
        <span class="sm:hidden">Transfer</span>
    </button>
` : '';

            // Build the MAC transfer button HTML (for MAC stage)
            const macTransferBtnHtml = isMacStage ? `
    <button 
        type="button" 
        id="btn-mac-transfer" 
        class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground h-10 px-3 sm:px-4 py-2"
    >
        <svg xmlns="http://www.w3.org/2000/svg" 
            width="16" 
            height="16" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            stroke-width="2" 
            stroke-linecap="round" 
            stroke-linejoin="round" 
            class="lucide lucide-arrow-right-left mr-1.5">
            <path d="m16 3 4 4-4 4"/>
            <path d="M20 7H4"/>
            <path d="m8 21-4-4 4-4"/>
            <path d="M4 17h16"/>
        </svg>
        <span class="hidden sm:inline">Reassign</span>
        <span class="sm:hidden">Transfer</span>
    </button>
` : '';

            document.getElementById("action-buttons").classList.remove("hidden");
            actionsContainer.innerHTML = `                <button type="button" id="btn-reject" class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-3 sm:px-4 py-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x mr-1"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                    Reject
                </button>
                <button type="button" id="btn-revert" class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-3 sm:px-4 py-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-corner-up-left mr-1"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
                    <span class="hidden sm:inline">Revert to Employee</span>
                    <span class="sm:hidden">Revert</span>
                </button>
                ${transferBtnHtml}
                ${macTransferBtnHtml}
                <button type="button" id="btn-approve" class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-3 sm:px-4 py-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check mr-1"><path d="M20 6 9 17l-5-5"/></svg>
                    Approve
                </button>
            `;

            document.getElementById('btn-approve').addEventListener('click', () => {
                const comment = document.getElementById('comment-text').value;
                window.showConfirmModal("Approve Claim", "Are you sure you want to approve this claim?", () => {
                    window.Store.decideClaim(claim.id, 'approve', comment);
                    document.getElementById('comment-text').value = '';
                    showToast("Claim approved successfully", "success");
                    renderClaim();
                });
            });

            document.getElementById('btn-revert').addEventListener('click', () => {
                const comment = document.getElementById('comment-text').value;
                if (!comment.trim()) {
                    showToast("Please provide a reason for reverting.", 'error');
                    return;
                }
                window.showConfirmModal("Revert Claim", "Are you sure you want to revert this claim to the employee?", () => {
                    window.Store.decideClaim(claim.id, 'revert', comment);
                    document.getElementById('comment-text').value = '';
                    showToast("Claim reverted successfully", "info");
                    renderClaim();
                });
            });

            document.getElementById('btn-reject').addEventListener('click', () => {
                const comment = document.getElementById('comment-text').value;
                if (!comment.trim()) {
                    showToast("Please provide a reason for rejection.", 'error');
                    return;
                }
                window.showConfirmModal("Reject Claim", "Are you sure you want to reject this claim? This cannot be undone.", () => {
                    window.Store.decideClaim(claim.id, 'reject', comment);
                    document.getElementById('comment-text').value = '';
                    showToast("Claim rejected", "error");
                    renderClaim();
                });
            });

            // Transfer button logic (only when at Supervisor Review stage)
            const transferBtn = document.getElementById('btn-transfer');
            if (transferBtn) {
                transferBtn.addEventListener('click', () => {
                    openTransferModal(claim.id);
                });
            }

            // MAC Transfer button logic (only when at MAC Review stage)
            const macTransferBtn = document.getElementById('btn-mac-transfer');
            if (macTransferBtn) {
                macTransferBtn.addEventListener('click', () => {
                    openMacTransferModal(claim.id);
                });
            }
        } else {
            document.getElementById("action-buttons").classList.remove("hidden");
            actionsContainer.innerHTML = `                <button type="button" id="btn-comment" class="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2">
                    Add comment
                </button>
            `;

            document.getElementById('btn-comment').addEventListener('click', () => {
                const comment = document.getElementById('comment-text').value;
                if (!comment.trim()) return;
                window.Store.addComment(claim.id, comment);
                document.getElementById('comment-text').value = '';
                renderClaim();
            });
        }
    }


    renderClaim();
    // ── Supervisor Transfer Modal Logic ──────────────────────────────────
    let currentTransferClaimId = null;

    function openTransferModal(claimId) {
        currentTransferClaimId = claimId;
        const modal = document.getElementById('transfer-modal');
        const select = document.getElementById('transfer-supervisor-select');
        console.log("!!!!!!!!!!!!!!!!")
        const commentField = document.getElementById('transfer-comment');

        // Populate dropdown with supervisors (excluding current user)
        const supervisors = window.Store.listSupervisors().filter(s => s.id !== session.user.id);
        select.innerHTML = `<option value="">— Choose supervisor —</option>` +
            supervisors.map(s => `<option value="${s.id}">${s.name} (${s.empId}-${s.project})</option>`).join('');

        commentField.value = '';
        modal.classList.remove('hidden');
    }

    function closeTransferModal() {
        const modal = document.getElementById('transfer-modal');
        modal.classList.add('hidden');
        currentTransferClaimId = null;
    }

    // Modal event listeners
    const transferCancelBtn = document.getElementById('transfer-cancel');
    const transferConfirmBtn = document.getElementById('transfer-confirm');
    const transferBackdrop = document.getElementById('transfer-modal-backdrop');

    if (transferCancelBtn) {
        transferCancelBtn.addEventListener('click', closeTransferModal);
    }
    if (transferBackdrop) {
        transferBackdrop.addEventListener('click', closeTransferModal);
    }
    if (transferConfirmBtn) {
        // transferConfirmBtn.addEventListener('click', () => {
        //     const select = document.getElementById('transfer-supervisor-select');
        //     console.log("&&&&&&&&&&&&&&&&")
        //     const targetId = select.value;

        //     if (!targetId) {
        //         showToast('Please select a supervisor to transfer to.', 'error');
        //         return;
        //     }

        //     window.Store.transferClaim(currentTransferClaimId, targetId, 'supervisor');
        //     closeTransferModal();
        //     renderClaim();
        // });
         transferConfirmBtn.addEventListener('click', () => {
    const select = document.getElementById('transfer-supervisor-select');
    const targetId = select.value;

    if (!targetId) {
        showToast('Please select a supervisor to transfer to.', 'error');
        return;
    }

    // ✅ NEW: Confirmation popup
    window.showConfirmModal("Reassign Claim", "Are you sure you want to reassign this claim?", () => {
        // ✅ Call transfer function
        window.Store.transferClaim(currentTransferClaimId, targetId, 'supervisor');

        showToast("Claim reassigned successfully!", "success");

        closeTransferModal();
        // Redirect to queue since this claim is no longer in the current user's queue
        window.location.href = 'queue.html';
    });
    });

    }

    // ── MAC Transfer Modal Logic ──────────────────────────────────
    let currentMacTransferClaimId = null;

    function openMacTransferModal(claimId) {
        currentMacTransferClaimId = claimId;
        const modal = document.getElementById('mac-transfer-modal');
        const select = document.getElementById('mac-transfer-select');
        const commentField = document.getElementById('mac-transfer-comment');

        // Populate dropdown with MAC approvers (excluding current user)
        const macApprovers = window.Store.listMacApprovers().filter(m => m.id !== session.user.id);

        select.innerHTML = `<option value="">— Choose MAC approver —</option>` +
            macApprovers.map(m => `<option value="${m.id}">${m.name} (${m.empId}-${m.project})</option>`).join('');

        commentField.value = '';
        modal.classList.remove('hidden');
    }

    function closeMacTransferModal() {
        const modal = document.getElementById('mac-transfer-modal');
        modal.classList.add('hidden');
        currentMacTransferClaimId = null;
    }

    // MAC Modal event listeners
    const macTransferCancelBtn = document.getElementById('mac-transfer-cancel');
    const macTransferConfirmBtn = document.getElementById('mac-transfer-confirm');
    const macTransferBackdrop = document.getElementById('mac-transfer-modal-backdrop');

    if (macTransferCancelBtn) {
        macTransferCancelBtn.addEventListener('click', closeMacTransferModal);
    }
    if (macTransferBackdrop) {
        macTransferBackdrop.addEventListener('click', closeMacTransferModal);
    }
    // if (macTransferConfirmBtn) {
    //     macTransferConfirmBtn.addEventListener('click', () => {
    //         const select = document.getElementById('mac-transfer-select');
    //         const targetId = select.value;

    //         if (!targetId) {
    //             showToast('Please select a MAC approver to transfer to.', 'error');
    //             return;
    //         }

    //         window.Store.transferClaim(currentMacTransferClaimId, targetId, 'mac_approver');
    //         closeMacTransferModal();
    //         renderClaim();
    //     });
    // }
     if (macTransferConfirmBtn) {
        macTransferConfirmBtn.addEventListener('click', () => {

        const select = document.getElementById('mac-transfer-select');
        const targetId = select.value;

        if (!targetId) {
            showToast('Please select a MAC approver to transfer to.', 'error');
            return;
        }

        // ✅ Confirmation popup
        window.showConfirmModal("Reassign Claim", "Are you sure you want to reassign this claim to another MAC approver?", () => {
            // ✅ SAME transfer function (reuse)
            window.Store.transferClaim(currentMacTransferClaimId, targetId, 'mac_approver');

            showToast("Claim reassigned successfully!", "success");

            closeMacTransferModal();
            // Redirect to queue since this claim is no longer in the current user's queue
            window.location.href = 'queue.html';
        });
        });
    }
});




