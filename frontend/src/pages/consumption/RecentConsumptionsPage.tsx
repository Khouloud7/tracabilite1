import React, { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../auth/AuthContext";
import { getComponentType } from "../../lib/api/componentTypes.api";
import { generateRemainderLabelPdf } from "../../lib/pdf/remainderLabelPdf";

// ✅ STB details (backend: GET /api/stock/batches/{stbCode})
import { getBatchByStb, type BatchDetailsResponse } from "../../lib/api/batchConsumptions.api";

// ✅ NEW batch recap PDF (your latest FR layout)
import { generateConsumptionBatchRecapPdf } from "../../lib/pdf/consumptionBatchRecapPdf";

import {
    getMyRecentConsumptions,
    type ConsumptionHistoryItem,
} from "../../lib/api/consumptionHistory.api";
import { getMyIssues, type ConsumptionIssueResponse } from "../../lib/api/consumptionIssues.api";

const safeLower = (v: unknown) =>
    (typeof v === "string" ? v : v == null ? "" : String(v)).toLowerCase();

function keyOfPNBNNS(pn?: string | null, bn?: string | null, sn?: string | null) {
    return `${pn ?? ""}|${bn ?? ""}|${sn ?? ""}`;
}

function statusLabel(status: ConsumptionIssueResponse["status"]) {
    if (status === "OPEN") return "En cours";
    if (status === "RESOLVED") return "Acceptée";
    if (status === "REFUSED") return "Refusée";
    return status;
}

function statusColor(status: ConsumptionIssueResponse["status"]) {
    if (status === "OPEN") return "#0ea5e9";
    if (status === "RESOLVED") return "#16a34a";
    if (status === "REFUSED") return "#dc2626";
    return "#64748b";
}

export default function RecentConsumptionsPage() {
    const nav = useNavigate();
    const { role, user } = useAuth();

    // ✅ seuls CUTTING + ADMIN ont le droit de scanner STB + voir modal + imprimer
    const canStb = role === "CUTTING" || role === "ADMIN";
    const canPrint = canStb;

    const [items, setItems] = useState<ConsumptionHistoryItem[]>([]);
    const [issues, setIssues] = useState<ConsumptionIssueResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [limit, setLimit] = useState(10);
    const [q, setQ] = useState("");

    // ✅ STB scan
    const stbRef = useRef<HTMLInputElement | null>(null);
    const [stbQuery, setStbQuery] = useState("");
    const [stbLoading, setStbLoading] = useState(false);

    // ✅ modal data
    const [stbOpen, setStbOpen] = useState(false);
    const [stbData, setStbData] = useState<BatchDetailsResponse | null>(null);
    const [stbPrintLoading, setStbPrintLoading] = useState(false);

    // snapshot old list for "old -> new"
    const prevMapRef = useRef<Record<number, ConsumptionHistoryItem>>({});

    async function loadAll() {
        setLoading(true);
        try {
            // snapshot before reload
            const snap: Record<number, ConsumptionHistoryItem> = {};
            for (const it of items) snap[it.traceId] = it;
            prevMapRef.current = snap;

            const [cons, myIssues] = await Promise.all([getMyRecentConsumptions(limit), getMyIssues()]);
            setItems(Array.isArray(cons) ? cons : []);
            setIssues(Array.isArray(myIssues) ? myIssues : []);
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Impossible de charger",
                text: e?.response?.data?.error || "Erreur inconnue",
            });
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [limit]);

    // ✅ auto refresh after accepted correction (event from AppLayout)
    useEffect(() => {
        const fn = () => loadAll();
        window.addEventListener("consumption:refresh", fn);
        return () => window.removeEventListener("consumption:refresh", fn);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // focus STB input when allowed
    useEffect(() => {
        if (!canStb) return;
        setTimeout(() => stbRef.current?.focus(), 0);
    }, [canStb]);

    // map issues by PN|BN|SN (last created wins)
    const issueByKey = useMemo(() => {
        const m: Record<string, ConsumptionIssueResponse> = {};
        const sorted = [...issues].sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));
        for (const it of sorted) {
            const k = keyOfPNBNNS(it.partNumber, it.batchSage, it.serialNumber);
            if (!m[k]) m[k] = it;
        }
        return m;
    }, [issues]);

    const filtered = useMemo(() => {
        const s = safeLower(q).trim();
        if (!s) return items;
        return items.filter((x) => {
            return (
                safeLower(x.partNumber).includes(s) ||
                safeLower(x.batchSage).includes(s) ||
                safeLower(x.serialNumber).includes(s) ||
                safeLower(x.project).includes(s)
            );
        });
    }, [items, q]);

    function renderRemainingWithCorrection(x: ConsumptionHistoryItem, issue?: ConsumptionIssueResponse) {
        const prev = prevMapRef.current[x.traceId];
        const oldVal = prev?.remainingQtyAfter;
        const newVal = x.remainingQtyAfter;

        const changed =
            oldVal != null &&
            Number.isFinite(Number(oldVal)) &&
            Number.isFinite(Number(newVal)) &&
            Math.abs(Number(oldVal) - Number(newVal)) > 1e-9;

        if (issue && issue.status === "RESOLVED" && issue.correctedRemainingQty != null) {
            return (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                    {changed && (
                        <span style={{ textDecoration: "line-through", color: "#64748b", fontSize: 12 }}>
                            {oldVal}
                        </span>
                    )}
                    <span style={{ fontWeight: 950 }}>{newVal}</span>
                    <span style={{ fontSize: 11, fontWeight: 900, color: "#16a34a" }}>Corrigé</span>
                </div>
            );
        }
        return <span>{newVal}</span>;
    }

    async function showIssueDetails(issue: ConsumptionIssueResponse) {
        await Swal.fire({
            icon: issue.status === "OPEN" ? "info" : issue.status === "RESOLVED" ? "success" : "error",
            title: "Détails de la réclamation",
            html: `
        <div style="text-align:left;font-size:13px">
          <div><b>Statut :</b> ${statusLabel(issue.status)}</div>
          <div><b>Article :</b> ${issue.partNumber} / ${issue.batchSage} / ${issue.serialNumber}</div>
          <div><b>Qté saisie :</b> ${issue.attemptedQty}</div>
          <div><b>Reste au signalement :</b> ${issue.remainingAtReport}</div>
          ${
                issue.status === "RESOLVED" && issue.correctedRemainingQty != null
                    ? `<div><b>Nouveau restant :</b> ${issue.correctedRemainingQty}</div>`
                    : ""
            }
          ${issue.message ? `<div><b>Message :</b> ${issue.message}</div>` : ""}
          ${issue.correctionNote ? `<div><b>Note admin :</b> ${issue.correctionNote}</div>` : ""}
        </div>
      `,
        });
    }

    // ✅ PRINT from row: ONLY "Rouleau entamé" (remaining > 0)
    async function openPdfFromRow(x: ConsumptionHistoryItem) {
        if (!canPrint) return;

        try {
            const remaining = Number(x.remainingQtyAfter ?? 0);

            // ✅ only printable case
            if (!Number.isFinite(remaining) || remaining <= 0) {
                Swal.fire({
                    icon: "info",
                    title: "Aucune impression nécessaire",
                    text: "Ce produit est totalement consommé. Seuls les rouleaux entamés sont imprimables.",
                });
                return;
            }

            const ct = await getComponentType(x.partNumber);

            const project = (x.project ?? "").trim() || "—";
            const bn = x.batchSage ?? "";
            const sn = x.serialNumber ?? "";

            const pdfBlob = await generateRemainderLabelPdf({
                date: new Date(x.createdAt),
                project,
                partNumber: x.partNumber,
                supplier: ct.supplier,
                description: ct.description,
                largeur: ct.largeur,
                rotation: ct.rotation,
                plisMax: ct.plisMax,
                batchNumber: bn,
                lotNumber: sn,
                remainingQty: remaining,
            });

            const url = URL.createObjectURL(pdfBlob);
            window.open(url, "_blank");
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Impression impossible",
                text: e?.response?.data?.error || "Le PDF n’a pas pu être généré.",
            });
        }
    }

    // ✅ SCAN STB -> if exists -> open modal with details + print button
    async function scanStbAndOpenModal() {
        if (!canStb) return;

        const stb = stbQuery.trim();
        if (!stb) return;

        setStbLoading(true);
        try {
            const details = await getBatchByStb(stb);
            setStbData(details);
            setStbOpen(true);

            setStbQuery("");
            setTimeout(() => stbRef.current?.focus(), 0);
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "STB introuvable",
                text: e?.response?.data?.error || e?.response?.data?.message || "Aucun batch trouvé pour ce STB.",
            });
            setStbQuery("");
            setTimeout(() => stbRef.current?.focus(), 0);
        } finally {
            setStbLoading(false);
        }
    }

    // ✅ print from modal (batch recap PDF)
    async function printStbFromModal() {
        if (!canPrint || !stbData) return;

        setStbPrintLoading(true);
        try {
            const printedBy = user
                ? `${user.fullName ?? ""} (${user.matricule ?? ""})`.trim()
                : (stbData.printedBy ?? "—");

            const group: any = {
                stbCode: stbData.stbCode,
                componentTypeCode: stbData.componentTypeCode,
                project: stbData.project,
                printedBy,
                createdAt: stbData.createdAt,

                // used by your PDF to fetch CT description
                componentTypePartNumber: stbData.lines?.[0]?.partNumber ?? "",

                // used only to compute total qty
                lines: (stbData.lines ?? []).map((l) => ({
                    partNumber: l.partNumber,
                    batchSage: l.batchSage,
                    serialNumber: l.serialNumber,
                    qtyConsumed: l.qtyConsumed,
                    remainingAfter: l.remainingAfter,
                })),
            };

            const pdfBlob = await generateConsumptionBatchRecapPdf({
                date: new Date(stbData.createdAt),
                batches: [group],
            });

            const url = URL.createObjectURL(pdfBlob);
            window.open(url, "_blank");
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Impression impossible",
                text: e?.response?.data?.error || e?.response?.data?.message || e?.message || "Erreur inconnue",
            });
        } finally {
            setStbPrintLoading(false);
        }
    }

    const stbTotalQty = useMemo(() => {
        if (!stbData?.lines) return 0;
        return stbData.lines.reduce((acc, l) => acc + (Number(l.qtyConsumed) || 0), 0);
    }, [stbData]);

    return (
        <div style={{ padding: 18 }}>
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                }}
            >
                <div>
                    <div style={{ fontSize: 22, fontWeight: 950, color: "#0f172a" }}>
                        Mes consommations récentes
                    </div>
                    <div style={{ color: "#64748b", marginTop: 4 }}>
                        Toutes les actions liées aux réclamations sont visibles ici.
                    </div>
                    <div style={{ marginTop: 6, color: "#64748b", fontSize: 12, fontWeight: 800 }}>
                        Rôle: {role ?? "—"}
                    </div>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Rechercher PN / BN / SN / projet…"
                        style={inpStyle}
                    />

                    <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} style={inpStyle}>
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                    </select>

                    {/* ✅ STB SCAN (ONLY CUTTING/ADMIN) */}
                    <input
                        ref={stbRef}
                        value={stbQuery}
                        onChange={(e) => setStbQuery(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                scanStbAndOpenModal();
                            }
                        }}
                        placeholder={canStb ? "Scanner STB… (Entrée = ouvrir)" : "STB réservé CUTTING / ADMIN"}
                        style={{ ...inpStyle, minWidth: 260, fontFamily: mono, fontWeight: 900 }}
                        disabled={!canStb || stbLoading}
                    />

                    <button
                        onClick={scanStbAndOpenModal}
                        disabled={!canStb || stbLoading}
                        style={!canStb ? btnDisabled : (stbLoading ? btnDisabled : btnStb)}
                        title={!canStb ? "Réservé CUTTING / ADMIN" : "Vérifier STB et ouvrir le modal"}
                    >
                        {stbLoading ? "Vérification…" : "Ouvrir (STB)"}
                    </button>

                    <button onClick={loadAll} disabled={loading} style={loading ? btnDisabled : btnRefresh}>
                        {loading ? "Chargement…" : "Rafraîchir"}
                    </button>
                </div>
            </div>

            <div style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                    <div style={{ fontWeight: 900, color: "#0f172a" }}>
                        Items ({filtered.length}) {loading ? "— loading…" : ""}
                    </div>
                    <div style={{ color: "#64748b", fontSize: 13 }}>dernières consommations</div>
                </div>

                <div style={{ overflowX: "auto" }}>
                    <table style={table}>
                        <thead>
                        <tr>
                            <th style={th}>Date</th>
                            <th style={th}>PN</th>
                            <th style={th}>BN</th>
                            <th style={th}>SN</th>
                            <th style={th}>Qté consommée</th>
                            <th style={th}>Reste après</th>
                            <th style={th}>Projet</th>
                            <th style={th}>Issue</th>
                            <th style={th}>Action</th>
                            <th style={th}>Imprimer</th>
                        </tr>
                        </thead>

                        <tbody>
                        {filtered.map((x) => {
                            const k = keyOfPNBNNS(x.partNumber, x.batchSage, x.serialNumber);
                            const issue = issueByKey[k];

                            const remaining = Number(x.remainingQtyAfter ?? 0);
                            const canPrintRemainder = canPrint && Number.isFinite(remaining) && remaining > 0;

                            return (
                                <tr key={x.traceId}>
                                    <td style={td}>{new Date(x.createdAt).toLocaleString()}</td>
                                    <td style={tdMono}>{x.partNumber ?? "—"}</td>
                                    <td style={tdMono}>{x.batchSage ?? "—"}</td>
                                    <td style={tdMono}>{x.serialNumber ?? "—"}</td>
                                    <td style={tdNum}>{x.consumedQty}</td>
                                    <td style={tdNum}>{renderRemainingWithCorrection(x, issue)}</td>
                                    <td style={td}>{x.project ?? "—"}</td>

                                    <td style={td}>
                                        {issue ? (
                                            <span style={{ fontWeight: 950, color: statusColor(issue.status) }}>
                                                {statusLabel(issue.status)}
                                            </span>
                                        ) : (
                                            <span style={{ color: "#64748b", fontWeight: 800 }}>—</span>
                                        )}

                                        {issue?.correctionNote ? (
                                            <div
                                                style={{
                                                    color: "#64748b",
                                                    fontSize: 12,
                                                    marginTop: 2,
                                                    maxWidth: 260,
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis",
                                                    whiteSpace: "nowrap",
                                                }}
                                            >
                                                Note: {issue.correctionNote}
                                            </div>
                                        ) : null}
                                    </td>

                                    <td style={td}>
                                        {!issue ? (
                                            <button
                                                style={btnWarn}
                                                onClick={() => nav("/consumption/report-issue", { state: { item: x } })}
                                            >
                                                Signaler une erreur
                                            </button>
                                        ) : (
                                            <button style={btnInfo} onClick={() => showIssueDetails(issue)}>
                                                Détails
                                            </button>
                                        )}
                                    </td>

                                    <td style={td}>
                                        {canPrintRemainder ? (
                                            <button style={btnPrint} onClick={() => openPdfFromRow(x)}>
                                                Imprimer (rouleau entamé)
                                            </button>
                                        ) : (
                                            <button style={btnDisabled} disabled title="Totalement consommé">
                                                —
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}

                        {!loading && filtered.length === 0 && (
                            <tr>
                                <td style={td} colSpan={10}>
                                    Aucun item.
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>

                <div style={{ marginTop: 12, color: "#64748b", fontSize: 13 }}>
                    Astuce: si tu n’as pas l’item dans la liste, augmente le limit à 50.
                </div>
            </div>

            {/* ========================= MODAL STB ========================= */}
            {stbOpen && (
                <div
                    style={overlay}
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            setStbOpen(false);
                            setTimeout(() => stbRef.current?.focus(), 0);
                        }
                    }}
                >
                    <div style={modal}>
                        <div style={modalHeader}>
                            <div>
                                <div style={{ fontWeight: 950, fontSize: 16 }}>Détails de consommation (STB)</div>
                                <div style={{ color: "#64748b", fontSize: 12, fontFamily: mono }}>
                                    {stbData?.stbCode ?? "—"}
                                </div>
                            </div>

                            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                                {canPrint ? (
                                    <button
                                        onClick={printStbFromModal}
                                        disabled={stbPrintLoading || !stbData}
                                        style={stbPrintLoading ? btnDisabled : btnPrint}
                                    >
                                        {stbPrintLoading ? "Impression…" : "Imprimer le PDF Batch"}
                                    </button>
                                ) : null}

                                <button
                                    style={btnBaseWhite}
                                    onClick={() => {
                                        setStbOpen(false);
                                        setTimeout(() => stbRef.current?.focus(), 0);
                                    }}
                                >
                                    Fermer
                                </button>
                            </div>
                        </div>

                        <div style={{ padding: 14 }}>
                            {stbData ? (
                                <>
                                    <div style={metaGrid}>
                                        <div>
                                            <b>Projet :</b> {stbData.project ?? "—"}
                                        </div>
                                        <div>
                                            <b>Type :</b> {stbData.componentTypeCode ?? "—"}
                                        </div>
                                        <div>
                                            <b>Qté totale :</b> {stbTotalQty}
                                        </div>
                                        <div>
                                            <b>Date :</b> {new Date(stbData.createdAt).toLocaleString("fr-FR")}
                                        </div>
                                        <div style={{ gridColumn: "1 / -1" }}>
                                            <b>Créé par :</b> {stbData.printedBy ?? "—"}
                                        </div>
                                    </div>

                                    <div style={{ overflowX: "auto", marginTop: 12 }}>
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
                                            {(stbData.lines ?? []).map((l, idx) => (
                                                <tr key={`${l.traceId ?? "t"}-${l.stockItemId ?? "s"}-${idx}`}>
                                                    <td style={tdMono}>{l.partNumber ?? "—"}</td>
                                                    <td style={tdMono}>{l.batchSage ?? "—"}</td>
                                                    <td style={tdMono}>{l.serialNumber ?? "—"}</td>
                                                    <td style={tdNum}>{l.qtyConsumed}</td>
                                                    <td style={tdNum}>{l.remainingAfter}</td>
                                                </tr>
                                            ))}

                                            {(stbData.lines ?? []).length === 0 && (
                                                <tr>
                                                    <td style={td} colSpan={5}>
                                                        Aucune ligne.
                                                    </td>
                                                </tr>
                                            )}
                                            </tbody>
                                        </table>
                                    </div>

                                    {!canPrint && (
                                        <div style={{ marginTop: 10, color: "#64748b", fontSize: 12, fontWeight: 800 }}>
                                            Impression réservée CUTTING / ADMIN.
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div style={{ color: "#64748b" }}>Aucune donnée.</div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ================= styles ================= */

const mono =
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

const card: React.CSSProperties = {
    background: "white",
    border: "1px solid rgba(15,23,42,0.08)",
    borderRadius: 18,
    padding: 16,
    marginTop: 14,
    boxShadow: "rgba(2,6,23,0.06) 0px 18px 40px",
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

const inpStyle: React.CSSProperties = {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    outline: "none",
    minWidth: 210,
};

/* ===== buttons ===== */

const btnBase: React.CSSProperties = {
    padding: "8px 10px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    fontWeight: 950,
    cursor: "pointer",
    transition: "transform 120ms ease, opacity 120ms ease",
};

const btnRefresh: React.CSSProperties = {
    ...btnBase,
    background: "rgba(14,165,233,0.12)",
    border: "1px solid rgba(14,165,233,0.35)",
    color: "#075985",
};

const btnWarn: React.CSSProperties = {
    ...btnBase,
    background: "rgba(239,68,68,0.10)",
    border: "1px solid rgba(239,68,68,0.30)",
    color: "#7f1d1d",
};

const btnInfo: React.CSSProperties = {
    ...btnBase,
    background: "rgba(99,102,241,0.12)",
    border: "1px solid rgba(99,102,241,0.35)",
    color: "#312e81",
};

const btnPrint: React.CSSProperties = {
    ...btnBase,
    background: "rgba(34,197,94,0.12)",
    border: "1px solid rgba(34,197,94,0.35)",
    color: "#14532d",
};

const btnStb: React.CSSProperties = {
    ...btnBase,
    background: "rgba(234,179,8,0.14)", // jaune
    border: "1px solid rgba(234,179,8,0.35)",
    color: "#7c4a03",
};

const btnBaseWhite: React.CSSProperties = {
    ...btnBase,
    background: "white",
};

const btnDisabled: React.CSSProperties = {
    ...btnBase,
    background: "rgba(148,163,184,0.18)",
    border: "1px solid rgba(148,163,184,0.25)",
    color: "#64748b",
    cursor: "not-allowed",
    opacity: 0.7,
};

/* ===== modal styles ===== */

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

const modalHeader: React.CSSProperties = {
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
