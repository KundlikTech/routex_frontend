// store.js
const CLAIMS_KEY = "routex_claims";
const NOTIF_KEY = "routex_notifications";
const AUDIT_KEY = "routex_audit";
const SLA_KEY = "routex_sla";
const DUPLOG_KEY = "routex_dup_logs";

function getSession() {
    const raw = localStorage.getItem('routex_session');
    return raw ? JSON.parse(raw) : null;
}

function read(key, fallback) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
}

function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    // Trigger custom event for reactivity (simulating React state updates)
    window.dispatchEvent(new CustomEvent("routex:store", { detail: key }));
}

const defaultSLA = [
    { id: "s1", stage: "Supervisor Review", hours: 24, reminderHours: 18, escalateTo: "admin" },
    { id: "s2", stage: "MAC Review", hours: 48, reminderHours: 36, escalateTo: "admin" },
    { id: "s3", stage: "Finance Review", hours: 72, reminderHours: 60, escalateTo: "admin" },
];

function seed() {
    if (!localStorage.getItem(SLA_KEY)) write(SLA_KEY, defaultSLA);
    if (!localStorage.getItem(CLAIMS_KEY)) {
        const now = Date.now();
        const sample = [
            {
                id: "C-1001",
                employeeId: "1", // Ramesh
                employeeName: "Ramesh Kumar",
                date: new Date(now - 86400000 * 3).toISOString().slice(0, 10),
                fromLocation: "Office - Siruseri",
                toLocation: "Client Site - Guindy",
                billNumber: "BILL-77231",
                amount: 420,
                mode: "Cab",
                purpose: "Client meeting",
                status: "Supervisor Review",
                submittedAt: new Date(now - 3600000 * 6).toISOString(),
                slaDueAt: new Date(now + 3600000 * 18).toISOString(),
                attachments: [],
                timeline: [
                    { at: new Date(now - 3600000 * 6).toISOString(), by: "Ramesh Kumar", role: "employee", action: "Submitted" },
                ],
            },
            {
                id: "C-1002",
                employeeId: "1",
                employeeName: "Ramesh Kumar",
                date: new Date(now - 86400000 * 10).toISOString().slice(0, 10),
                fromLocation: "Home - Velachery",
                toLocation: "Office - Siruseri",
                billNumber: "BILL-77100",
                amount: 280,
                mode: "Auto",
                purpose: "Late night shift",
                status: "Approved",
                submittedAt: new Date(now - 86400000 * 9).toISOString(),
                slaDueAt: new Date(now - 86400000 * 8).toISOString(),
                attachments: [],
                timeline: [
                    { at: new Date(now - 86400000 * 9).toISOString(), by: "Ramesh Kumar", role: "employee", action: "Submitted" },
                    { at: new Date(now - 86400000 * 8).toISOString(), by: "Suresh Sharma", role: "supervisor", action: "Approved" },
                    { at: new Date(now - 86400000 * 7).toISOString(), by: "Anjali Desai", role: "mac_approver", action: "Approved" },
                    { at: new Date(now - 86400000 * 6).toISOString(), by: "Vikram Singh", role: "finance_approver", action: "Approved" },
                ],
            },
        ];
        write(CLAIMS_KEY, sample);
    }
}
seed();

function listClaims() {
    return read(CLAIMS_KEY, []);
}

function getClaim(id) {
    return listClaims().find((c) => c.id === id);
}

function saveClaims(claims) {
    write(CLAIMS_KEY, claims);
}

function checkDuplicate(input) {
    const claims = listClaims();
    for (const c of claims) {
        if (input.excludeId && c.id === input.excludeId) continue;
        if (c.employeeId !== input.employeeId) continue;
        if (c.billNumber && input.billNumber && c.billNumber.trim().toLowerCase() === input.billNumber.trim().toLowerCase()) {
            return { isDuplicate: true, reason: `Bill number already used in ${c.id}`, matchId: c.id };
        }
        if (c.date === input.date && Math.abs(c.amount - input.amount) < 0.01) {
            return { isDuplicate: true, reason: `Same date & amount as ${c.id}`, matchId: c.id };
        }
    }
    return { isDuplicate: false };
}

function nextStage(status) {
    switch (status) {
        case "Submitted":
        case "Supervisor Review":
            return "MAC Review";
        case "MAC Review":
            return "Finance Review";
        case "Finance Review":
            return "Approved";
        default:
            return status;
    }
}

function getSlaRules() {
    return read(SLA_KEY, defaultSLA);
}

function saveSlaRules(rules) {
    write(SLA_KEY, rules);
}

function createClaim(input) {
    const claims = listClaims();
    const id = `C-${1000 + claims.length + 1}`;
    const session = getSession();
    if (!session) throw new Error("No active session");

    const dup = checkDuplicate({ employeeId: input.employeeId, date: input.date, amount: input.amount, billNumber: input.billNumber });
    const sla = getSlaRules().find((s) => s.stage === "Supervisor Review");

    const claim = {
        ...input,
        id,
        status: "Supervisor Review",
        submittedAt: new Date().toISOString(),
        slaDueAt: new Date(Date.now() + (sla?.hours ?? 24) * 3600000).toISOString(),
        duplicateFlag: dup.isDuplicate,
        duplicateReason: dup.reason,
        timeline: [
            { at: new Date().toISOString(), by: session.user.name, role: session.user.role, action: "Submitted" },
            ...(dup.isDuplicate ? [{ at: new Date().toISOString(), by: "System", role: "system", action: "Duplicate flag", comment: dup.reason }] : []),
        ],
    };

    saveClaims([claim, ...claims]);

    if (dup.isDuplicate) {
        const logs = read(DUPLOG_KEY, []);
        write(DUPLOG_KEY, [{ id: `D-${Date.now()}`, claimId: id, at: new Date().toISOString(), reason: dup.reason, employee: input.employeeName }, ...logs]);
    }

    audit(`Created claim ${id}`);
    notifyApproversFor(claim);
    return claim;
}

function decideClaim(id, decision, comment) {
    const claims = listClaims();
    const session = getSession();
    if (!session) throw new Error("No session");

    const idx = claims.findIndex((c) => c.id === id);
    if (idx < 0) return;

    const c = { ...claims[idx] };
    const ev = {
        at: new Date().toISOString(),
        by: session.user.name,
        role: session.user.role,
        action: decision === "approve" ? "Approved" : decision === "reject" ? "Rejected" : "Reverted",
        comment,
    };

    c.timeline = [...c.timeline, ev];

    if (decision === "reject") {
        c.status = "Rejected";
    } else if (decision === "revert") {
        c.status = "Draft";
    } else {
        c.status = nextStage(c.status);
        const stageRule = getSlaRules().find((s) => s.stage === c.status);
        if (stageRule) c.slaDueAt = new Date(Date.now() + stageRule.hours * 3600000).toISOString();
    }

    claims[idx] = c;
    saveClaims(claims);
    audit(`${decision === "approve" ? "Approved" : "Rejected"} ${id}`);
    pushNotification({
        title: `Claim ${id} ${decision === "approve" ? "approved" : "rejected"}`,
        message: comment || `${session.user.name} ${decision}d your claim.`,
        link: `claim_detail.html?id=${id}`,
    });
}

function addComment(id, comment) {
    const claims = listClaims();
    const session = getSession();
    if (!session) return;
    const idx = claims.findIndex((c) => c.id === id);
    if (idx < 0) return;
    claims[idx].timeline.push({
        at: new Date().toISOString(),
        by: session.user.name,
        role: session.user.role,
        action: "Comment",
        comment,
    });
    saveClaims(claims);
}

// Notifications
function listNotifications() {
    return read(NOTIF_KEY, []);
}

function pushNotification(n) {
    const list = listNotifications();
    write(NOTIF_KEY, [{ id: `N-${Date.now()}`, at: new Date().toISOString(), read: false, ...n }, ...list].slice(0, 50));
}

function markAllRead() {
    write(
        NOTIF_KEY,
        listNotifications().map((n) => ({ ...n, read: true }))
    );
}

function notifyApproversFor(c) {
    pushNotification({ title: `New claim ${c.id}`, message: `${c.employeeName} • ₹${c.amount} • ${c.mode}`, link: `claim_detail.html?id=${c.id}` });
}

// Audit
function audit(action, target = "") {
    const session = getSession();
    const list = read(AUDIT_KEY, []);
    write(AUDIT_KEY, [
        { id: `A-${Date.now()}`, at: new Date().toISOString(), actor: session?.user.name || "system", action, target },
        ...list,
    ].slice(0, 500));
}

function listAudit() {
    return read(AUDIT_KEY, []);
}

function listDuplicateLogs() {
    return read(DUPLOG_KEY, []);
}

function queueForRole(role) {
    const all = listClaims();
    const session = getSession();
    if (role === "supervisor") {
        return all.filter((c) => {
            if (c.status !== "Supervisor Review") return false;
            // If claim is assigned to a specific supervisor, only that supervisor sees it
            if (c.assignedSupervisorId) {
                return c.assignedSupervisorId === session?.user?.id;
            }
            // Unassigned claims are visible to all supervisors
            return true;
        });
    }
    if (role === "mac_approver") {
        return all.filter((c) => {
            if (c.status !== "MAC Review") return false;
            // If claim is assigned to a specific MAC approver, only that approver sees it
            if (c.assignedMacApproverId) {
                return c.assignedMacApproverId === session?.user?.id;
            }
            // Unassigned claims are visible to all MAC approvers
            return true;
        });
    }
    if (role === "finance_approver") return all.filter((c) => c.status === "Finance Review");
    return all;
}

function reportSummary() {
    const all = listClaims();
    const byStatus = all.reduce((acc, c) => {
        acc[c.status] = (acc[c.status] || 0) + 1;
        return acc;
    }, {});
    const totalAmount = all.reduce((s, c) => s + c.amount, 0);
    const approved = all.filter((c) => c.status === "Approved" || c.status === "Paid");
    const approvedAmount = approved.reduce((s, c) => s + c.amount, 0);
    return { count: all.length, byStatus, totalAmount, approvedAmount, approvedCount: approved.length };
}

/**
 * Transfer a claim to another approver.
 * @param {string} claimId
 * @param {string} targetUserId
 * @param {string} transferType - 'supervisor' or 'mac_approver'
 */
function transferClaim(claimId, targetUserId, transferType) {
    const claims = listClaims();
    const session = getSession();
    if (!session) throw new Error("No session");

    const idx = claims.findIndex((c) => c.id === claimId);
    if (idx < 0) return;

    // Look up target user name from Auth
    const allUsers = window.Auth ? window.Auth.listUsers() : [];
    const targetUser = allUsers.find(u => u.id === targetUserId);
    const targetName = targetUser ? targetUser.name : targetUserId;

    const roleLabel = transferType === 'mac_approver' ? 'MAC Approver' : 'Supervisor';

    const c = { ...claims[idx] };

    // Set the appropriate assignment field
    if (transferType === 'mac_approver') {
        c.assignedMacApproverId = targetUserId;
    } else {
        c.assignedSupervisorId = targetUserId;
    }

    c.timeline = [...c.timeline, {
        at: new Date().toISOString(),
        by: session.user.name,
        role: session.user.role,
        action: `Transferred to ${roleLabel} ${targetName}`,
        comment: `Claim reassigned from ${session.user.name} to ${targetName} (${roleLabel})`,
    }];

    claims[idx] = c;
    saveClaims(claims);
    audit(`Transferred claim ${claimId} to ${roleLabel} ${targetName}`);
    pushNotification({
        title: `Claim ${claimId} transferred to you`,
        message: `${session.user.name} transferred claim ${claimId} to you for ${roleLabel} review.`,
        link: `claim_detail.html?id=${claimId}`,
    });
}

function listSupervisors() {
    const allUsers = window.Auth ? window.Auth.listUsers() : [];
    return allUsers.filter(u => u.role === "supervisor" && u.status === "active");
}

function listMacApprovers() {
    const allUsers = window.Auth ? window.Auth.listUsers() : [];
    return allUsers.filter(u => u.role === "mac_approver" && u.status === "active");
}

// Expose to window for global access across pages
window.Store = {
    listClaims, getClaim, createClaim, decideClaim, addComment,
    listNotifications, markAllRead, listAudit, listDuplicateLogs,
    queueForRole, reportSummary, getSlaRules, saveSlaRules,
    transferClaim, listSupervisors, listMacApprovers
};
