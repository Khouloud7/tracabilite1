import type {StockStatus} from "./enums";

export type StockItemResponse = {
    id: number;
    partNumber: string;
    batchSage: string;
    serialNumber: string | null;
    receivedQty: number;
    remainingQty: number;
    status: StockStatus;
    createdAt: string;
};

export type ConsumeStockRequest = {
    stockItemId: number;
    qty: number;
    note?: string;
};
