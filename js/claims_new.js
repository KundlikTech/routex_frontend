// claims_new.js
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.Store === 'undefined') return;

    const sessionRaw = localStorage.getItem('routex_session');
    if (!sessionRaw) return;
    const session = JSON.parse(sessionRaw);

    const form = document.getElementById('new-claim-form');
    const dateInput = document.getElementById('date');
    const modeInput = document.getElementById('mode');
    const fromInput = document.getElementById('from');
    const toInput = document.getElementById('to');
    const billInput = document.getElementById('bill');
    const amountInput = document.getElementById('amount');
    const purposeInput = document.getElementById('purpose');
    const filesInput = document.getElementById('files');
    const submitBtn = document.getElementById('submit-btn');
    const draftBtn = document.getElementById('draft-btn');

    // ------------------------------------
    // CLAIM AMOUNT RANGE VALIDATION (NEW)
    // ------------------------------------

    const amountErrorMsg = document.createElement('div');
    amountErrorMsg.className = 'text-destructive text-sm mt-1 hidden';
    amountInput.parentElement.appendChild(amountErrorMsg);

    function getClaimAmountLimits() {
        if (!window.Store.getClaimAmountLimits) return null;
        return window.Store.getClaimAmountLimits();
    }

    function validateClaimAmount(showAlert = false) {
        const limits = getClaimAmountLimits();
        if (!limits) return true;

        const amount = Number(amountInput.value);
        if (!amount) return true;

        const { minAmount, maxAmount } = limits;

        if (amount < minAmount || amount > maxAmount) {
            const msg = `Allowed claim amount is between ₹${minAmount} and ₹${maxAmount}`;
            amountErrorMsg.textContent = msg;
            amountErrorMsg.classList.remove('hidden');
            if (showAlert) showToast(msg,'error');
            return false;
        }

        amountErrorMsg.classList.add('hidden');
        return true;
    }

    amountInput.addEventListener('input', () => {
        validateClaimAmount(false);
    });
    
    amountInput.addEventListener('blur', () => {
        amountErrorMsg.classList.add('hidden');
    });


    // Attachments
    let attachments = [];
    const attachmentsList = document.getElementById('attachments-list');

    function renderAttachments() {
        if (attachments.length === 0) {
            attachmentsList.classList.add('hidden');
            return;
        }
        attachmentsList.classList.remove('hidden');
        attachmentsList.innerHTML = attachments.map((a, i) => `
            <li class="flex items-center justify-between rounded-md border bg-card px-3 py-2 text-sm">
                <span class="truncate">${a.name} <span class="text-muted-foreground">(${Math.round(a.size / 1024)} KB)</span></span>
                <button type="button" class="remove-file-btn inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground h-8 w-8" data-index="${i}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                </button>
            </li>
        `).join('');

        document.querySelectorAll('.remove-file-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.currentTarget.getAttribute('data-index'));
                attachments.splice(idx, 1);
                renderAttachments();
            });
        });
    }

    filesInput.addEventListener('change', async (e) => {
        const files = e.target.files;
        if (!files) return;
        const allowed = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
        
        for (const f of Array.from(files)) {
            if (!allowed.includes(f.type)) {
                showToast(`Unsupported file ${f.name}. Must be PDF or JPG/PNG.`,'error');
                continue;
            }
            if (f.size > 15 * 1024 * 1024) {
                showToast(`File too large: ${f.name} exceeds 15 MB.`,'error');
                continue;
            }
            
            const dataUrl = await new Promise((res) => {
                const r = new FileReader();
                r.onload = () => res(r.result);
                r.readAsDataURL(f);
            });
            attachments.push({ name: f.name, type: f.type, size: f.size, dataUrl });
        }
        renderAttachments();
    });

    // Duplicate Check
    const dupAlert = document.getElementById('dup-alert');
    const dupTitle = document.getElementById('dup-title');
    const dupDesc = document.getElementById('dup-desc');
    const dupIconWarn = document.getElementById('dup-icon-warn');
    const dupIconOk = document.getElementById('dup-icon-ok');

    let debounceTimer;

    function checkDup() {
        const date = dateInput.value;
        const amount = Number(amountInput.value);
        const billNumber = billInput.value;

        if (!date || !amount || (!billNumber && !amount)) {
            dupAlert.classList.add('hidden');
            return;
        }

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            const r = window.Store.checkDuplicate({
                employeeId: session.user.id,
                date,
                amount,
                billNumber,
                excludeId: typeof existingId !== 'undefined' ? existingId : undefined
            });

            dupAlert.classList.remove('hidden');
            if (r.isDuplicate) {
                dupAlert.classList.add('text-destructive', 'border-destructive/50');
                dupAlert.classList.remove('border-success/40', 'bg-success/10');
                dupIconWarn.classList.remove('hidden');
                dupIconOk.classList.add('hidden');
                dupTitle.textContent = "Possible duplicate detected";
                dupDesc.textContent = r.reason;
            } else {
                dupAlert.classList.remove('text-destructive', 'border-destructive/50');
                dupAlert.classList.add('border-success/40', 'bg-success/10');
                dupIconWarn.classList.add('hidden');
                dupIconOk.classList.remove('hidden');
                dupTitle.textContent = "No duplicates found";
                dupDesc.textContent = "Looks unique. You can submit safely.";
            }
        }, 350);
    }

    dateInput.addEventListener('input', checkDup);
    amountInput.addEventListener('input', checkDup);
    billInput.addEventListener('input', checkDup);

    // Rehan's contribution starts here
   
    // ------------------------------------
    // CALENDAR QUARTER + 15‑DAY GRACE PERIOD
    // ------------------------------------

    function getQuarterWithGrace(today = new Date()) {
        const year = today.getFullYear();
        const month = today.getMonth(); // 0–11

        let qStart, qEnd, prevQEnd;

        // Determine current quarter
        if (month <= 2) { // Q1
            qStart = new Date(year, 0, 1);
            qEnd = new Date(year, 2, 31);
            prevQEnd = new Date(year - 1, 11, 31);
        } else if (month <= 5) { // Q2
            qStart = new Date(year, 3, 1);
            qEnd = new Date(year, 5, 30);
            prevQEnd = new Date(year, 2, 31);
        } else if (month <= 8) { // Q3
            qStart = new Date(year, 6, 1);
            qEnd = new Date(year, 8, 30);
            prevQEnd = new Date(year, 5, 30);
        } else { // Q4
            qStart = new Date(year, 9, 1);
            qEnd = new Date(year, 11, 31);
            prevQEnd = new Date(year, 8, 30);
        }

        // Grace start = 15 days before previous quarter end
        const graceStart = new Date(prevQEnd);
        graceStart.setDate(graceStart.getDate() - 14);

        const format = d => d.toISOString().slice(0, 10);

        return {
            min: format(graceStart),
            max: format(qEnd)
        };
    }

    // Apply limits
    const { min: quarterMin, max: quarterMax } = getQuarterWithGrace();

    dateInput.min = quarterMin;
    dateInput.max = quarterMax;
    // Rehan's contribution ends

    // Draft Edit Support
    const urlParams = new URLSearchParams(window.location.search);
    const existingId = urlParams.get('id');
    let existingClaim = null;

    if (existingId) {
        existingClaim = window.Store.getClaim(existingId);
        if (existingClaim && (existingClaim.status === 'Draft' || existingClaim.status === 'Reverted') && existingClaim.employeeId === session.user.id) {
            dateInput.value = existingClaim.date || '';
            modeInput.value = existingClaim.mode || 'Cab';
            fromInput.value = existingClaim.fromLocation || '';
            toInput.value = existingClaim.toLocation || '';
            billInput.value = existingClaim.billNumber || '';
            amountInput.value = existingClaim.amount || '';
            purposeInput.value = existingClaim.purpose || '';
            if (existingClaim.attachments && existingClaim.attachments.length > 0) {
                attachments = existingClaim.attachments;
                renderAttachments();
            }
            const isReverted = existingClaim.status === 'Reverted';
            document.querySelector('h1').textContent = isReverted ? 'Edit & Resubmit Claim' : 'Edit Draft Claim';
            submitBtn.textContent = isReverted ? 'Resubmit Claim' : 'Submit Draft';
            if (isReverted) {
                // Show a hint about why it was reverted
                const lastRevert = [...existingClaim.timeline].reverse().find(t => t.action === 'Reverted');
                if (lastRevert && lastRevert.comment) {
                    const hint = document.createElement('div');
                    hint.className = 'rounded-md border border-amber-400 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 p-3 text-sm mb-4';
                    hint.innerHTML = `<strong>Returned for revision:</strong> "${lastRevert.comment}" — by ${lastRevert.by}`;
                    form.prepend(hint);
                }
            }
        }
    }
    
    // Form Submit
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveClaim(false);
    });

    if (draftBtn) {
        draftBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            
            if (!validateClaimAmount(true)) return;
            
            if (attachments.length === 0) {
                showToast('Please attach a PDF or image of your bill.','error');
                return;
            }

            draftBtn.disabled = true;
            draftBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-loader-2 mr-2 animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Saving...';
            
            await saveClaim(true);
        });
    }

    async function saveClaim(isDraft) {
        // Amount range validation
        if (!validateClaimAmount(true)) return;

        // Basic validation
        if (attachments.length === 0) {
            showToast('Please attach a PDF or image of your bill.','error');
            return;
        }

        if (!isDraft) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-loader-2 mr-2 animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Submitting...';
        }

        // Simulate network
        await new Promise(r => setTimeout(r, 400));

        const payload = {
            employeeId: session.user.id,
            employeeName: session.user.name,
            date: dateInput.value,
            fromLocation: fromInput.value,
            toLocation: toInput.value,
            billNumber: billInput.value,
            amount: Number(amountInput.value),
            mode: modeInput.value,
            purpose: purposeInput.value,
            attachments,
            status: isDraft ? 'Draft' : 'Submitted'
        };

        let claim;
        if (existingClaim) {
            claim = window.Store.updateClaim(existingId, payload);
        } else {
            claim = window.Store.createClaim(payload);
        }

        showToast(`Claim ${isDraft ? 'saved as draft' : 'submitted'}! Reference: ${claim.id}`, 'success');
        window.location.href = `claim_detail.html?id=${claim.id}`;
    }
});
