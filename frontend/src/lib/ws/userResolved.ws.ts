import { Client } from "@stomp/stompjs";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8088";
const WS_URL = API_URL.replace(/^http/, "ws") + "/ws";

export type IssueResolvedAlert = {
    id: number;
    resolvedAt: string;
    accepted: boolean;
    partNumber: string;
    batchSage: string;
    serialNumber: string;
    attemptedQty: number;
    correctedRemainingQty?: number | null;
    adminNote?: string | null;
};

export function connectResolvedForUser(matricule: string, onAlert: (a: IssueResolvedAlert) => void) {
    const client = new Client({
        brokerURL: WS_URL,
        reconnectDelay: 4000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        debug: () => {},
    });

    client.onConnect = () => {
        client.subscribe(`/topic/users/${matricule}/consumption-issues-resolved`, (msg) => {
            onAlert(JSON.parse(msg.body));
        });
    };

    client.activate();
    return () => client.deactivate();
}
