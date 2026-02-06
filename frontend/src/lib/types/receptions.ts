export type ReceptionLineRequest = {
    batchNumber: string;
    serialNumber: string;
    qty?: number;
};

export type CreateReceptionRequest = {
    partNumber: string;
    batchSupplier?: string;
    lines: ReceptionLineRequest[];
};

export type BatchResponse = {
    id: number;
    partNumber: string;
    batchSupplier: string | null;
    batchSage: string;
    createdAt: string;
};
