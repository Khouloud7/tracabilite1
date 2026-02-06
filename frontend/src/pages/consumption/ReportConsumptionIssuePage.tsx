import React, { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import { useLocation, useNavigate } from "react-router-dom";
import { reportConsumptionIssue } from "../../lib/api/consumptionIssues.api";
import type { ConsumptionHistoryItem } from "../../lib/api/consumptionHistory.api";

type LocationState = { item?: ConsumptionHistoryItem };

export default function ReportConsumptionIssuePage() {
    const nav = useNavigate();
    const loc = useLocation();
    const state = (loc.state || {}) as LocationState;

    const item = state.item;

    const [attemptedQty, setAttemptedQty] = useState<string>("");
    const [message, setMessage] = useState("");
    const [sending, setSending] = useState(false);

    useEffect(() => {
        if (!item) {
            Swal.fire({
                icon: "warning",
                title: "Aucun item sélectionné",
                text: "Retourne à la page des consommations récentes et choisis un item.",
            }).then(() => nav("/consumption/recent"));
        } else {
            // par défaut : on met la quantité consommée comme base
            setAttemptedQty(String(item.consumedQty));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const qtyNum = attemptedQty.trim() ? Number(attemptedQty) : NaN;

    const canSend = useMemo(() => {
        return !!item && Number.isFinite(qtyNum) && qtyNum > 0 && !sending;
    }, [item, qtyNum, sending]);

    async function onSend() {
        if (!item) return;

        if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
            Swal.fire({ icon: "error", title: "Quantité invalide", text: "attemptedQty doit être > 0" });
            return;
        }

        setSending(true);
        try {
            await reportConsumptionIssue({
                partNumber: item.partNumber,
                batchSage: item.batchSage,
                serialNumber: item.serialNumber,
                attemptedQty: qtyNum,
                traceLogId: item.traceId,     // ✅ NEW (le traceId de l’historique)
                message: message.trim() || undefined,
            });

            await Swal.fire({
                icon: "success",
                title: "Signalement envoyé",
                text: "L’administrateur pourra corriger la quantité restante.",
            });

            nav("/consumption/recent");
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Envoi impossible",
                text: e?.response?.data?.error || "Erreur inconnue",
            });
        } finally {
            setSending(false);
        }
    }

    if (!item) return null;

    return (
        <div style={{ padding: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                <div>
                    <div style={{ fontSize: 22, fontWeight: 950, color: "#0f172a" }}>Signaler une erreur</div>
                    <div style={{ color: "#64748b", marginTop: 4 }}>
                        Basé sur ta consommation récente — tu n’as pas besoin de re-scanner.
                    </div>
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                    <button style={btnGhost} onClick={() => nav("/consumption/recent")} disabled={sending}>
                        Retour
                    </button>
                    <button style={btnWarn} onClick={onSend} disabled={!canSend}>
                        {sending ? "Envoi…" : "Envoyer le signalement"}
                    </button>
                </div>
            </div>

            <div style={card}>
                <div style={{ fontWeight: 900, color: "#0f172a", marginBottom: 10 }}>Item sélectionné</div>

                <div style={grid}>
                    <Field label="PN" value={item.partNumber} mono />
                    <Field label="BN" value={item.batchSage} mono />
                    <Field label="SN" value={item.serialNumber} mono />
                    <Field label="Date" value={new Date(item.createdAt).toLocaleString()} />
                    <Field label="Qté consommée (log)" value={String(item.consumedQty)} />
                    <Field label="Reste après (log)" value={String(item.remainingQtyAfter)} />
                    <Field label="Projet" value={item.project || "—"} />
                    <Field label="Note" value={item.note || "—"} />
                </div>

                <div style={{ height: 12 }} />

                <div style={{ fontWeight: 900, color: "#0f172a", marginBottom: 6 }}>Ce que tu as saisi par erreur</div>
                <div style={{ color: "#64748b", fontSize: 13, marginBottom: 10 }}>
                    Exemple: tu as tapé <b>50</b> au lieu de <b>5</b>.
                </div>

                <div style={grid2}>
                    <div>
                        <label style={lbl}>Quantité saisie (erronée) *</label>
                        <input
                            value={attemptedQty}
                            onChange={(e) => setAttemptedQty(e.target.value)}
                            type="number"
                            step="0.01"
                            style={inp}
                            placeholder="Quantité saisie"
                            disabled={true}
                        />
                    </div>

                    <div>
                        <label style={lbl}>Message (optionnel)</label>
                        <input
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            style={inp}
                            placeholder="Ex: j’ai tapé 50 au lieu de 5…"
                            disabled={sending}
                        />
                    </div>
                </div>

                {!canSend && (
                    <div style={hint}>
                        Vérifie que <b>attemptedQty</b> est un nombre &gt; 0.
                    </div>
                )}
            </div>
        </div>
    );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
    return (
        <div style={{ border: "1px solid rgba(15,23,42,0.08)", borderRadius: 14, padding: 10 }}>
            <div style={{ fontSize: 12, color: "#64748b", fontWeight: 800 }}>{label}</div>
            <div style={{ marginTop: 3, fontWeight: 900, color: "#0f172a", fontFamily: mono ? "ui-monospace,monospace" : undefined }}>
                {value}
            </div>
        </div>
    );
}

const card: React.CSSProperties = {
    background: "white",
    border: "1px solid rgba(15,23,42,0.08)",
    borderRadius: 18,
    padding: 16,
    marginTop: 14,
    boxShadow: "rgba(2,6,23,0.06) 0px 18px 40px",
};

const grid: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    gap: 10,
};

const grid2: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr 2fr",
    gap: 10,
};

const lbl: React.CSSProperties = { display: "block", marginBottom: 6, fontWeight: 900, color: "#0f172a" };

const inp: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    outline: "none",
};

const btnWarn: React.CSSProperties = {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(239,68,68,0.25)",
    background: "rgba(239,68,68,0.08)",
    color: "#7f1d1d",
    fontWeight: 950,
    cursor: "pointer",
};

const btnGhost: React.CSSProperties = {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    background: "white",
    color: "#0f172a",
    fontWeight: 900,
    cursor: "pointer",
};

const hint: React.CSSProperties = {
    marginTop: 12,
    padding: 10,
    borderRadius: 12,
    border: "1px solid rgba(245,158,11,0.25)",
    background: "rgba(245,158,11,0.08)",
    color: "#7c2d12",
    fontWeight: 800,
    fontSize: 13,
};
