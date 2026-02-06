export type TraceabilityLogResponse = {
    id: number;
    partNumber: string;
    batchSage: string;
    serialNumber?: string | null;
    eventType: string;
    deltaQty: number;
    remainingQty: number;
    project?: string | null;
    note?: string | null;
    createdAt: string;

    actorId: number;
    actorMatricule: string;
    actorFullName: string;
    actorRole: string;
};
