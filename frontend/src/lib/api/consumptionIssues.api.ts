import { http } from "./http";

export type IssueStatus = "OPEN" | "RESOLVED" | "REFUSED";

export type ReportConsumptionIssueRequest = {
    partNumber: string;
    batchSage: string;
    serialNumber: string;
    attemptedQty: number;
    traceLogId: number;     // ✅ NEW
    message?: string;
};

export type ResolveConsumptionIssueRequest =
    | {
    accepted: true;
    correctedRemainingQty: number;   // obligatoire si accepté
    correctionNote?: string;
}
    | {
    accepted: false;
    correctionNote?: string;          // refus → pas de qty
};

export type ConsumptionIssueResponse = {
    id: number;
    status: IssueStatus;
    createdAt: string;

    stockItemId: number;
    partNumber: string;
    batchSage: string;
    serialNumber: string;

    currentRemainingQty: number;
    attemptedQty: number;
    remainingAtReport: number;
    message: string | null;

    reporterId: number;
    reporterMatricule: string;
    reporterFullName: string;

    resolvedById: number | null;
    resolvedByMatricule: string | null;
    resolvedByFullName: string | null;
    resolvedAt: string | null;

    correctedRemainingQty: number | null;
    correctionNote: string | null;
    qtyBeforeConsume: number | null;
    qtyAfterConsume: number | null;

};

export async function reportConsumptionIssue(payload: ReportConsumptionIssueRequest) {
    const res = await http.post<ConsumptionIssueResponse>("/api/consumption-issues", payload);
    return res.data;
}

export async function getMyIssues() {
    const res = await http.get<ConsumptionIssueResponse[]>("/api/consumption-issues/me");
    return res.data;
}

export async function adminListIssues(status: IssueStatus = "OPEN") {
    const res = await http.get<ConsumptionIssueResponse[]>("/api/admin/consumption-issues", {
        params: { status },
    });
    return res.data;
}

export async function adminResolveIssue(id: number, payload: ResolveConsumptionIssueRequest) {
    const res = await http.post<ConsumptionIssueResponse>(`/api/admin/consumption-issues/${id}/resolve`, payload);
    return res.data;
}
export async function lookupMyIssue(partNumber: string, batchSage: string, serialNumber: string) {
    const res = await http.get<ConsumptionIssueResponse | null>("/api/consumption-issues/lookup", {
        params: { partNumber, batchSage, serialNumber },
    });
    return res.data;
}
