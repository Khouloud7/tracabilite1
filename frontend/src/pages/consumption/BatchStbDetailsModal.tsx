import React, { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../../auth/AuthContext";
import { getBatchByStb, type BatchDetailsResponse } from "../../lib/api/batchConsumptions.api";
import { generateConsumptionBatchRecapPdf } from "../../lib/pdf/consumptionBatchRecapPdf";

function safeLower(v: unknown) {
    return (typeof v === "string" ? v : v == null ? "" : String(v)).toLowerCase();
}

export default function BatchStbDetailsModal({
                                                 open,
                                                 onClose,
                                                 stbCode,
                                             }: {
    open: boolean;
    onClose: () => void;
    stbCode: string;
}) {
    const { role, user } = useAuth();
    const canPrint = role === "CUTTING" || role === "ADMIN";

    const [data, setData] = useState<BatchDetailsResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [printing, setPrinting] = useState(false);
    const [q, setQ] = useState("");

    useEffect(() => {
        if (!open) return;
        const code = (stbCode ?? "").trim();
        if (!code) return;

        (async () => {
            setLoading(true);
            setData(null);
            try {
                const res = await getBatchByStb(code);
                setData(res);
            } catch (e: any) {
                Swal.fire({
                    icon: "error",
                    title: "STB introuvable",
                    text: e?.response?.data?.error || e?.response?.data?.message || "Aucune consommation trouvée pour ce STB.",
                });
                onClose();
            } finally {
                setLoading(false);
            }
        })();
    }, [open, stbCode, onClose]);

    const filteredLines = useMemo(() => {
        const s = safeLower(q).trim();
        const lines = data?.lines ?? [];
        if (!s) return lines;
        return lines.filter((l) => {
            return (
                safeLower(l.partNumber).includes(s) ||
                safeLower(l.batchSage).includes(s) ||
                safeLower(l.serialNumber).includes(s)
            );
        });
    }, [q, data]);

    const totalQty = useMemo(() => {
        return (data?.lines ?? []).reduce((acc, l) => acc + (Number(l.qtyConsumed) || 0), 0);
    }, [data]);

    async function onPrint() {
        if (!canPrint || !data) return;

        setPrinting(true);
        try {
            const printedBy =
                user ? `${user.fullName ?? ""} (${user.matricule ?? ""})`.trim() : (data.printedBy ?? "—");

            // Adapter vers le format attendu par ton PDF "batch recap"
            const group: any = {
                stbCode: data.stbCode,
                componentTypeCode: data.componentTypeCode,
                project: data.project,
                printedBy,
                createdAt: data.createdAt,

                // IMPORTANT: utilisé par le PDF pour récupérer la description via getComponentType(...)
                componentTypePartNumber: data.lines?.[0]?.partNumber ?? "",

                // le PDF calcule "Qté totale" à partir des lines (même si pas de tableau)
                lines: (data.lines ?? []).map((l) => ({
                    partNumber: l.partNumber,
                    batchSage: l.batchSage,
                    serialNumber: l.serialNumber,
                    qtyConsumed: l.qtyConsumed,
                    remainingAfter: l.remainingAfter,
                })),
            };

            const blob = await generateConsumptionBatchRecapPdf({
                date: new Date(data.createdAt),
                batches: [group],
            });

            const url = URL.createObjectURL(blob);
            window.open(url, "_blank");
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Impression impossible",
                text: e?.response?.data?.error || e?.message || "Le PDF n’a pas pu être généré.",
            });
        } finally {
            setPrinting(false);
        }
    }

    if (!open) return null;

    return (
        <div
            style={overlay}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div style={modal}>
                <div style={header}>
                    <div>
                        <div style={{ fontWeight: 950, fontSize: 16 }}>Détails de consommation (STB)</div>
                        <div style={{ color: "#64748b", fontSize: 12, fontFamily: mono }}>
                            {stbCode || "—"}
                        </div>
                    </div>

                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        {canPrint ? (
                            <button
                                onClick={onPrint}
                                disabled={printing || loading || !data}
                                style={printing ? btnDisabled : btnPrint}
                            >
                                {printing ? "Impression..." : "Imprimer le PDF"}
                            </button>
                        ) : (
                            <span style={{ color: "#64748b", fontSize: 12, fontWeight: 800 }}>
                Impression réservée CUTTING / ADMIN
              </span>
                        )}

                        <button style={btnClose} onClick={onClose}>
                            Fermer
                        </button>
                    </div>
                </div>

                <div style={{ padding: 14 }}>
                    {loading && <div style={{ color: "#64748b" }}>Chargement...</div>}

                    {data && (
                        <>
                            <div style={metaGrid}>
                                <div>
                                    <b>Projet :</b> {data.project ?? "—"}
                                </div>
                                <div>
                                    <b>Type :</b> {data.componentTypeCode ?? "—"}
                                </div>
                                <div>
                                    <b>Quantité totale :</b> {totalQty}
                                </div>
                                <div>
                                    <b>Date :</b> {new Date(data.createdAt).toLocaleString("fr-FR")}
                                </div>
                                <div style={{ gridColumn: "1 / -1" }}>
                                    <b>Créé par :</b> {data.printedBy ?? "—"}
                                </div>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, margin: "10px 0" }}>
                                <input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Filtrer PN / BatchSage / SN..."
                                    style={inp}
                                />
                                <div style={{ color: "#64748b", fontSize: 12 }}>
                                    Lignes affichées : <b>{filteredLines.length}</b>
                                </div>
                            </div>

                            <div style={{ overflowX: "auto" }}>
                                <table style={table}>
                                    <thead>
                                    <tr>
                                        <th style={th}>PN</th>
                                        <th style={th}>BatchSage</th>
                                        <th style={th}>SN</th>
                                        <th style={th}>Qté</th>
                                        <th style={th}>Reste</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {filteredLines.map((l, idx) => (
                                        <tr key={`${l.traceId ?? "t"}-${l.stockItemId ?? "s"}-${idx}`}>
                                            <td style={tdMono}>{l.partNumber ?? "—"}</td>
                                            <td style={tdMono}>{l.batchSage ?? "—"}</td>
                                            <td style={tdMono}>{l.serialNumber ?? "—"}</td>
                                            <td style={tdNum}>{l.qtyConsumed}</td>
                                            <td style={tdNum}>{l.remainingAfter}</td>
                                        </tr>
                                    ))}

                                    {filteredLines.length === 0 && (
                                        <tr>
                                            <td style={td} colSpan={5}>
                                                Aucune ligne.
                                            </td>
                                        </tr>
                                    )}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

/* styles inline */
const mono =
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

const overlay: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,.35)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 60,
};

const modal: React.CSSProperties = {
    width: "min(1020px, 95vw)",
    background: "#fff",
    borderRadius: 16,
    overflow: "hidden",
    border: "1px solid rgba(15,23,42,0.10)",
    boxShadow: "rgba(2,6,23,0.18) 0px 18px 60px",
};

const header: React.CSSProperties = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 14px",
    borderBottom: "1px solid rgba(15,23,42,0.08)",
};

const metaGrid: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 8,
    background: "rgba(15,23,42,0.03)",
    border: "1px solid rgba(15,23,42,0.08)",
    borderRadius: 14,
    padding: 10,
    fontSize: 13,
};

const inp: React.CSSProperties = {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    outline: "none",
    minWidth: 280,
};

const table: React.CSSProperties = {
    width: "100%",
    borderCollapse: "separate",
    borderSpacing: 0,
    fontSize: 13,
};

const th: React.CSSProperties = {
    textAlign: "left",
    padding: "10px 10px",
    borderBottom: "1px solid rgba(15,23,42,0.08)",
    color: "#0f172a",
    fontWeight: 900,
    whiteSpace: "nowrap",
};

const td: React.CSSProperties = {
    padding: "10px 10px",
    borderBottom: "1px solid rgba(15,23,42,0.06)",
    color: "#0f172a",
    whiteSpace: "nowrap",
};

const tdMono: React.CSSProperties = {
    ...td,
    fontFamily: mono,
};

const tdNum: React.CSSProperties = {
    ...td,
    textAlign: "right",
    fontVariantNumeric: "tabular-nums",
};

const btnBase: React.CSSProperties = {
    padding: "8px 10px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    fontWeight: 950,
    cursor: "pointer",
};

const btnClose: React.CSSProperties = {
    ...btnBase,
    background: "white",
};

const btnPrint: React.CSSProperties = {
    ...btnBase,
    background: "rgba(34,197,94,0.12)",
    border: "1px solid rgba(34,197,94,0.35)",
    color: "#14532d",
};

const btnDisabled: React.CSSProperties = {
    ...btnBase,
    background: "rgba(148,163,184,0.18)",
    border: "1px solid rgba(148,163,184,0.25)",
    color: "#64748b",
    cursor: "not-allowed",
    opacity: 0.7,
};
