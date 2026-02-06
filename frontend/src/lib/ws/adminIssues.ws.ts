import { Client } from "@stomp/stompjs";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8088";
const WS_URL = API_URL.replace(/^http/, "ws") + "/ws";

export type ConsumptionIssueAlert = {
    id: number;
    createdAt: string;
    partNumber: string;
    batchSage: string;
    serialNumber: string;
    attemptedQty: number;
    currentRemainingQty: number;
    reporterMatricule: string;
    reporterFullName: string;
    message?: string | null;
};

export function connectAdminIssueTopic(
    onAlert: (a: ConsumptionIssueAlert) => void
): () => void {
    const client = new Client({
        brokerURL: WS_URL, // ✅ WebSocket natif (pas SockJS)
        reconnectDelay: 4000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        debug: () => {},
    });

    client.onConnect = () => {
        client.subscribe("/topic/admin/consumption-issues", (msg) => {
            onAlert(JSON.parse(msg.body) as ConsumptionIssueAlert);
        });
    };

    client.activate();

    // ✅ cleanup SYNC: on "fire-and-forget" la Promise sans la retourner
    return () => {
        void client.deactivate();
    };
}
