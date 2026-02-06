import React, { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
    adminListIssues,
    adminResolveIssue,
    type ConsumptionIssueResponse,
    type IssueStatus,
} from "../../lib/api/consumptionIssues.api";
import {
    connectAdminIssueTopic,
    type ConsumptionIssueAlert,
} from "../../lib/ws/adminIssues.ws";

const toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 2600,
    timerProgressBar: true,
});

const safeLower = (v: any) =>
    typeof v === "string" ? v.toLowerCase() : v == null ? "" : String(v).toLowerCase();

function fmtAny(n: any) {
    const num = Number(n);
    return Number.isFinite(num) ? String(num) : "—";
}

function computeExactConsumed(it: any) {
    const before = it.qtyBeforeConsume;
    const after = it.qtyAfterConsume;
    if (before == null || after == null) return null;
    const b = Number(before);
    const a = Number(after);
    if (!Number.isFinite(b) || !Number.isFinite(a)) return null;
    return b - a;
}

/* =================== Calculator helpers (safe, no eval) =================== */

function isAllowedExpr(expr: string) {
    // digits, spaces, + - * / . ( )
    return /^[0-9+\-*/().\s]*$/.test(expr);
}

function evalExpr(exprRaw: string): number | null {
    const expr = (exprRaw ?? "").replace(/\s+/g, "");
    if (!expr) return null;
    if (!isAllowedExpr(expr)) return null;

    // Tokenize
    const tokens: string[] = [];
    let i = 0;

    while (i < expr.length) {
        const ch = expr[i];

        if (/[0-9.]/.test(ch)) {
            let j = i;
            while (j < expr.length && /[0-9.]/.test(expr[j])) j++;
            const numStr = expr.slice(i, j);
            if ((numStr.match(/\./g) || []).length > 1) return null;
            tokens.push(numStr);
            i = j;
            continue;
        }

        if ("+-*/()".includes(ch)) {
            // unary minus => "0 - x"
            if (ch === "-") {
                const prev = tokens[tokens.length - 1];
                const unary = !prev || "+-*/(".includes(prev);
                if (unary) tokens.push("0");
            }
            tokens.push(ch);
            i++;
            continue;
        }

        return null;
    }

    const prec: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2 };
    const output: string[] = [];
    const ops: string[] = [];

    for (const t of tokens) {
        if (!isNaN(Number(t))) {
            output.push(t);
        } else if ("+-*/".includes(t)) {
            while (ops.length) {
                const top = ops[ops.length - 1];
                if ("+-*/".includes(top) && prec[top] >= prec[t]) output.push(ops.pop()!);
                else break;
            }
            ops.push(t);
        } else if (t === "(") {
            ops.push(t);
        } else if (t === ")") {
            while (ops.length && ops[ops.length - 1] !== "(") output.push(ops.pop()!);
            if (!ops.length || ops[ops.length - 1] !== "(") return null;
            ops.pop();
        } else {
            return null;
        }
    }

    while (ops.length) {
        const op = ops.pop()!;
        if (op === "(" || op === ")") return null;
        output.push(op);
    }

    // RPN eval
    const st: number[] = [];
    for (const t of output) {
        if (!isNaN(Number(t))) st.push(Number(t));
        else {
            const b = st.pop();
            const a = st.pop();
            if (a == null || b == null) return null;
            let r: number;
            switch (t) {
                case "+":
                    r = a + b;
                    break;
                case "-":
                    r = a - b;
                    break;
                case "*":
                    r = a * b;
                    break;
                case "/":
                    if (b === 0) return null;
                    r = a / b;
                    break;
                default:
                    return null;
            }
            st.push(r);
        }
    }

    if (st.length !== 1) return null;
    const res = st[0];
    return Number.isFinite(res) ? res : null;
}

/* =================== Component =================== */

export default function AdminConsumptionIssuesPage() {
    const [statut, setStatut] = useState<IssueStatus>("OPEN");
    const [items, setItems] = useState<ConsumptionIssueResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [q, setQ] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const data = await adminListIssues(statut);
            setItems(Array.isArray(data) ? data : []);
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || "Une erreur inconnue est survenue.",
            });
        } finally {
            setLoading(false);
        }
    }, [statut]);

    useEffect(() => {
        load();
    }, [load]);

  

  // ✅ REALTIME admin alert
useEffect(() => {
    let disconnect: (() => void) | undefined;

    const setupConnection = async () => {
        disconnect = connectAdminIssueTopic((a: ConsumptionIssueAlert) => {


            toast.fire({
                icon: "warning",
                title: "Nouveau signalement",
                text: `${a.reporterFullName} (${a.reporterMatricule}) — ${a.partNumber}/${a.batchSage}/${a.serialNumber} (qty: ${a.attemptedQty})`,
            });

            // reload only if we're viewing OPEN issues
            if (statut === "OPEN") load();
        });
    };


    setupConnection();

    return () => {
        if (disconnect) disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
}, [statut]);



    const filtered = useMemo(() => {
        const s = safeLower(q).trim();
        if (!s) return items;
        return items.filter((x: any) => {
            return (
                safeLower(x.partNumber).includes(s) ||
                safeLower(x.batchSage).includes(s) ||
                safeLower(x.serialNumber).includes(s) ||
                safeLower(x.reporterMatricule).includes(s) ||
                safeLower(x.reporterFullName).includes(s) ||
                safeLower(x.message).includes(s) ||
                safeLower(x.correctionNote).includes(s)
            );
        });
    }, [items, q]);

    async function showDetails(it: any) {
        const statusLabel =
            it.status === "OPEN" ? "En cours" : it.status === "RESOLVED" ? "Accepté" : "Refusé";
        const exact = computeExactConsumed(it);
        const diff = exact == null ? null : Number(it.attemptedQty) - exact;

        await Swal.fire({
            icon: it.status === "RESOLVED" ? "success" : it.status === "REFUSED" ? "error" : "info",
            title: "Détails du signalement",
            html: `
        <div style="text-align:left;font-size:13px;line-height:1.45">
          <div><b>Statut :</b> ${statusLabel}</div>
          <div><b>Date :</b> ${new Date(it.createdAt).toLocaleString("fr-FR")}</div>
          <hr style="margin:8px 0;border:none;border-top:1px solid rgba(15,23,42,.08)" />

          <div><b>Opérateur :</b> ${it.reporterFullName} (${it.reporterMatricule})</div>
          <div><b>StockItemId :</b> ${it.stockItemId}</div>
          <div><b>Article :</b> ${it.partNumber} / ${it.batchSage} / ${it.serialNumber}</div>

          <hr style="margin:8px 0;border:none;border-top:1px solid rgba(15,23,42,.08)" />

          <div><b>Quantité avant consommation :</b> ${fmtAny(it.qtyBeforeConsume)}</div>
          <div><b>Quantité après consommation :</b> ${fmtAny(it.qtyAfterConsume)}</div>
          <div style="margin-top:6px;color:#64748b"><b>Calcul :</b> Quantité exacte consommée = Avant − Après = <b>${
                exact == null ? "—" : exact
            }</b></div>

          <hr style="margin:8px 0;border:none;border-top:1px solid rgba(15,23,42,.08)" />

          <div><b>Quantité saisie (erronée) :</b> ${fmtAny(it.attemptedQty)}</div>
          <div><b>Écart (saisie − exacte) :</b> ${diff == null ? "—" : diff}</div>

          <div style="margin-top:6px"><b>Reste au signalement :</b> ${fmtAny(it.remainingAtReport)}</div>
          <div><b>Reste actuel :</b> ${fmtAny(it.currentRemainingQty)}</div>

          ${it.message ? `<div style="margin-top:8px"><b>Message :</b> ${it.message}</div>` : ""}

          ${
                it.status !== "OPEN"
                    ? `
                <hr style="margin:8px 0;border:none;border-top:1px solid rgba(15,23,42,.08)" />
                <div><b>Traité par :</b> ${it.resolvedByFullName ?? "—"} (${it.resolvedByMatricule ?? "—"})</div>
                <div><b>Date traitement :</b> ${
                        it.resolvedAt ? new Date(it.resolvedAt).toLocaleString("fr-FR") : "—"
                    }</div>
                ${it.correctedRemainingQty != null ? `<div><b>Nouveau reste :</b> ${it.correctedRemainingQty}</div>` : ""}
                ${it.correctionNote ? `<div><b>Note admin :</b> ${it.correctionNote}</div>` : ""}
              `
                    : ""
            }
        </div>
      `,
        });
    }

    async function resolveOne(it: any) {
        const exact = computeExactConsumed(it);
        const diff = exact == null ? null : Number(it.attemptedQty) - exact;

        const res = await Swal.fire({
            icon: "question",
            title: "Traitement du signalement",
            html: `
        <div style="text-align:left;font-size:13px;line-height:1.45">
          <div><b>Opérateur :</b> ${it.reporterFullName} (${it.reporterMatricule})</div>
          <div><b>Article :</b> ${it.partNumber} / ${it.batchSage} / ${it.serialNumber}</div>
          <div><b>StockItemId :</b> ${it.stockItemId}</div>

          <hr style="margin:8px 0;border:none;border-top:1px solid rgba(15,23,42,.08)" />

          <div><b>Quantité avant conso :</b> ${fmtAny(it.qtyBeforeConsume)}</div>
          <div><b>Quantité après conso :</b> ${fmtAny(it.qtyAfterConsume)}</div>
          <div style="margin-top:6px;color:#64748b"><b>Quantité exacte consommée :</b> ${
                exact == null ? "—" : exact
            }</div>

          <div style="margin-top:6px"><b>Quantité saisie (erronée) :</b> ${fmtAny(it.attemptedQty)}</div>
          <div><b>Écart (saisie − exacte) :</b> ${diff == null ? "—" : diff}</div>

          ${it.message ? `<div style="margin-top:8px"><b>Message :</b> ${it.message}</div>` : ""}

          <div style="margin-top:8px;color:#64748b">
            Accepter = corriger le reste. Refuser = aucun changement stock.
          </div>
        </div>
      `,
            showConfirmButton: true,
            confirmButtonText: "Accepter",
            showDenyButton: true,
            denyButtonText: "Refuser",
            showCancelButton: true,
            cancelButtonText: "Annuler",
            reverseButtons: true,
        });

        if (res.isDismissed) return;

 // ❌ REFUSER
if (res.isDenied) {
    const noteRes = await Swal.fire({
        icon: "info",
        title: "Motif du refus",
        input: "text",
        inputPlaceholder: "Ex : stock correct, pas d'erreur…",
        showCancelButton: true,
        confirmButtonText: "Refuser",
        cancelButtonText: "Annuler",
    });

    if (noteRes.isDismissed) return;


    try {
        await adminResolveIssue(it.id, {
            accepted: false,
            correctionNote: (noteRes.value ?? "").trim() || undefined,
        });


        await Swal.fire({
            icon: "success",
            title: "Signalement refusé",
            text: "L'opérateur a été notifié.",
        });

        load();
    } catch (e: any) {
        Swal.fire({
            icon: "error",
            title: "Erreur",
            text: e?.response?.data?.error || "Erreur inconnue",
        });
    }
    return;
}

        if (!res.isConfirmed) return;

        /* =================== Correction modal with optional calculator =================== */

        const corrRes = await Swal.fire({
            icon: "question",
            title: "Corriger le stock",
            html: `
        <div style="text-align:left;font-size:13px;line-height:1.45">
          <div><b>Article :</b> ${it.partNumber} / ${it.batchSage} / ${it.serialNumber}</div>
          <div><b>Quantité avant conso :</b> ${fmtAny(it.qtyBeforeConsume)}</div>
          <div><b>Quantité après conso :</b> ${fmtAny(it.qtyAfterConsume)}</div>
          <div style="margin-top:6px;color:#64748b">
            <b>Quantité exacte consommée :</b> ${exact == null ? "—" : exact}
          </div>

          <hr style="margin:8px 0;border:none;border-top:1px solid rgba(15,23,42,.08)" />

          <div style="margin-top:6px;color:#64748b">Nouvelle quantité restante :</div>
          <input id="cd_qty" type="number" min="0" step="0.01"
                 value="${String(it.currentRemainingQty ?? 0)}"
                 style="width:100%;margin-top:6px;padding:10px 12px;border-radius:12px;border:1px solid rgba(15,23,42,.12);outline:none" />

          <div style="margin-top:10px;display:flex;align-items:center;gap:10px">
            <input id="cd_toggle" type="checkbox" />
            <label for="cd_toggle" style="user-select:none">Activer calculatrice</label>
          </div>

          <div id="cd_calc" style="display:none;margin-top:10px;padding:10px;border-radius:12px;border:1px solid rgba(15,23,42,.10);background:rgba(2,6,23,.02)">
            <div style="color:#64748b;font-size:12px">Expression (ex: 12.5-3*2)</div>
            <input id="cd_expr" type="text" placeholder="0"
                   style="width:100%;margin-top:6px;padding:10px 12px;border-radius:12px;border:1px solid rgba(15,23,42,.12);outline:none;font-family:ui-monospace,monospace" />

            <div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:10px">
              <div id="cd_preview" style="color:#0f172a;font-weight:900">Résultat : —</div>
              <button type="button" id="cd_use"
                      style="padding:8px 10px;border-radius:12px;border:1px solid rgba(15,23,42,.12);background:white;font-weight:900;cursor:pointer">
                Utiliser le résultat
              </button>
            </div>

            <div style="margin-top:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">
              ${[
                "7","8","9","/",
                "4","5","6","*",
                "1","2","3","-",
                "0",".","(","+",
                ")","⌫","C","=",
            ]
                .map((k) => `
                  <button type="button" class="cd_key" data-k="${k}"
                    style="padding:10px 0;border-radius:12px;border:1px solid rgba(15,23,42,.12);background:white;font-weight:950;cursor:pointer">
                    ${k}
                  </button>
                `)
                .join("")}
            </div>

            <div style="margin-top:8px;color:#64748b;font-size:12px">
              “=” calcule (et remplit), “Utiliser le résultat” remplit seulement.
            </div>
          </div>
        </div>
      `,
            showCancelButton: true,
            confirmButtonText: "Appliquer",
            cancelButtonText: "Annuler",
            reverseButtons: true,
            preConfirm: () => {
                const qtyEl = document.getElementById("cd_qty") as HTMLInputElement | null;
                const num = Number(qtyEl?.value);
                if (!Number.isFinite(num) || num < 0) {
                    Swal.showValidationMessage("La quantité corrigée doit être ≥ 0.");
                    return false as any;
                }
                return num;
            },
            didOpen: () => {
                const qtyEl = document.getElementById("cd_qty") as HTMLInputElement | null;
                const toggleEl = document.getElementById("cd_toggle") as HTMLInputElement | null;
                const calcWrap = document.getElementById("cd_calc") as HTMLDivElement | null;
                const exprEl = document.getElementById("cd_expr") as HTMLInputElement | null;
                const previewEl = document.getElementById("cd_preview") as HTMLDivElement | null;
                const useBtn = document.getElementById("cd_use") as HTMLButtonElement | null;

                const updatePreview = () => {
                    const expr = exprEl?.value ?? "";
                    const r = evalExpr(expr);
                    if (!previewEl) return;
                    previewEl.textContent = `Résultat : ${r == null ? "—" : r}`;
                };

                toggleEl?.addEventListener("change", () => {
                    if (!calcWrap) return;
                    calcWrap.style.display = toggleEl.checked ? "block" : "none";
                    if (toggleEl.checked) setTimeout(() => exprEl?.focus(), 0);
                });

                exprEl?.addEventListener("input", updatePreview);

                useBtn?.addEventListener("click", () => {
                    const r = evalExpr(exprEl?.value ?? "");
                    if (r == null) {
                        Swal.showValidationMessage("Expression invalide.");
                        return;
                    }
                    if (qtyEl) qtyEl.value = String(r);
                });

                document.querySelectorAll<HTMLButtonElement>(".cd_key").forEach((btn) => {
                    btn.addEventListener("click", () => {
                        const k = btn.dataset.k ?? "";
                        if (!exprEl) return;

                        exprEl.focus();

                        if (k === "C") {
                            exprEl.value = "";
                            updatePreview();
                            return;
                        }
                        if (k === "⌫") {
                            exprEl.value = exprEl.value.slice(0, -1);
                            updatePreview();
                            return;
                        }
                        if (k === "=") {
                            updatePreview();
                            const r = evalExpr(exprEl.value);
                            if (r == null) {
                                Swal.showValidationMessage("Expression invalide.");
                                return;
                            }
                            if (qtyEl) qtyEl.value = String(r);
                            return;
                        }

                        exprEl.value += k;
                        updatePreview();
                    });
                });

                updatePreview();
            },
        });

        if (corrRes.isDismissed) return;

        const correctedNum = Number(corrRes.value);
        if (!Number.isFinite(correctedNum) || correctedNum < 0) {
            Swal.fire({
                icon: "error",
                title: "Valeur invalide",
                text: "La quantité corrigée doit être ≥ 0.",
            });
            return;
        }

        const noteRes = await Swal.fire({
            icon: "info",
            title: "Note de correction (optionnel)",
            input: "text",
            inputPlaceholder: "Ex : erreur de saisie…",
            showCancelButton: true,
            confirmButtonText: "Valider",
            cancelButtonText: "Annuler",
        });

        if (noteRes.isDismissed) return;

        try {
            await adminResolveIssue(it.id, {
                accepted: true,
                correctedRemainingQty: correctedNum,
                correctionNote: (noteRes.value ?? "").trim() || undefined,
            });

            Swal.fire({
                icon: "success",
                title: "Correction appliquée",
                text: "Le stock a été mis à jour et l’opérateur notifié.",
            });

            load();
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || "Erreur inconnue",
            });
        }
    }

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
                        Admin — Erreurs de consommation
                    </div>
                    <div style={{ color: "#64748b", marginTop: 4 }}>
                        Liste des signalements et correction du stock
                    </div>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Rechercher..."
                        style={inpStyle}
                    />
                    <select
                        value={statut}
                        onChange={(e) => setStatut(e.target.value as IssueStatus)}
                        style={inpStyle}
                    >
                        <option value="OPEN">Ouvert</option>
                        <option value="RESOLVED">Accepté</option>
                        <option value="REFUSED">Refusé</option>
                    </select>
                    <button onClick={load} disabled={loading} style={btnPrimary}>
                        {loading ? "Chargement…" : "Rafraîchir"}
                    </button>
                </div>
            </div>

            <div style={card}>
                <div style={{ fontWeight: 900, color: "#0f172a", marginBottom: 10 }}>
                    Signalements ({filtered.length}) {loading ? "— chargement…" : ""}
                </div>

                <div style={{ overflowX: "auto" }}>
                    <table style={table}>
                        <thead>
                        <tr>
                            <th style={th}>Date</th>
                            <th style={th}>Utilisateur</th>
                            <th style={th}>PN</th>
                            <th style={th}>BN</th>
                            <th style={th}>SN</th>
                            <th style={th}>Avant</th>
                            <th style={th}>Après</th>
                            <th style={th}>Exact</th>
                            <th style={th}>Qté saisie</th>
                            <th style={th}>Message</th>
                            <th style={th}>Action</th>
                        </tr>
                        </thead>

                        <tbody>
                        {filtered.map((it: any) => {
                            const exact = computeExactConsumed(it);
                            return (
                                <tr key={it.id}>
                                    <td style={td}>{new Date(it.createdAt).toLocaleString("fr-FR")}</td>

                                    <td style={td}>
                                        <div style={{ fontWeight: 900 }}>{it.reporterFullName}</div>
                                        <div style={{ color: "#64748b", fontSize: 12 }}>{it.reporterMatricule}</div>
                                    </td>

                                    <td style={tdMono}>{it.partNumber}</td>
                                    <td style={tdMono}>{it.batchSage}</td>
                                    <td style={tdMono}>{it.serialNumber}</td>

                                    <td style={tdNum}>{fmtAny(it.qtyBeforeConsume)}</td>
                                    <td style={tdNum}>{fmtAny(it.qtyAfterConsume)}</td>
                                    <td style={tdNum}>{exact == null ? "—" : exact}</td>
                                    <td style={tdNum}>{fmtAny(it.attemptedQty)}</td>

                                    <td style={td}>{it.message || "—"}</td>

                                    <td style={td}>
                                        {it.status === "OPEN" ? (
                                            <div style={{ display: "flex", gap: 8 }}>
                                                <button style={btnWarn} onClick={() => resolveOne(it)}>
                                                    Traiter
                                                </button>
                                                <button style={btnGhost} onClick={() => showDetails(it)}>
                                                    Détails
                                                </button>
                                            </div>
                                        ) : (
                                            <button style={btnGhost} onClick={() => showDetails(it)}>
                                                {it.status === "RESOLVED" ? "✔ Accepté" : "✖ Refusé"} (détails)
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}

                        {!loading && filtered.length === 0 && (
                            <tr>
                                <td style={td} colSpan={11}>
                                    Aucun résultat.
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

/* ================= styles ================= */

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

const tdMono: React.CSSProperties = { ...td, fontFamily: "ui-monospace, monospace" };
const tdNum: React.CSSProperties = { ...td, textAlign: "right", fontVariantNumeric: "tabular-nums" };

const inpStyle: React.CSSProperties = {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    outline: "none",
    minWidth: 210,
};

const btnPrimary: React.CSSProperties = {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    background: "#0f172a",
    color: "white",
    fontWeight: 900,
    cursor: "pointer",
};

const btnWarn: React.CSSProperties = {
    padding: "8px 10px",
    borderRadius: 12,
    border: "1px solid rgba(239,68,68,0.25)",
    background: "rgba(239,68,68,0.08)",
    color: "#7f1d1d",
    fontWeight: 950,
    cursor: "pointer",
};

const btnGhost: React.CSSProperties = {
    padding: "8px 10px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    background: "white",
    color: "#0f172a",
    fontWeight: 900,
    cursor: "pointer",
};
