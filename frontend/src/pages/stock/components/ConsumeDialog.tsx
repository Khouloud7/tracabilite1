import React, { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import "../consume-dialog.css";
import { http } from "../../../lib/api/http";

// ✅ getComponentType + type (pour projet + remainder PDF)
import { getComponentType } from "../../../lib/api/componentTypes.api";
import type { ComponentTypeResponse } from "../../../lib/types/componentTypes";

// ✅ NEW: batch consume + PDF recap
import { consumeBatch, type ConsumeBatchGroup } from "../../../lib/api/consumeBatch.api";
import { generateConsumptionBatchRecapPdf } from "../../../lib/pdf/consumptionBatchRecapPdf";

export type StockItem = {
    id: number;
    partNumber: string;
    batchSage: string; // BN (Sage) => batch_sage en DB
    serialNumber: string;
    receivedQty: number;
    remainingQty: number;
    status: "AVAILABLE" | "CONSUMED";
    createdAt: string;
};

type Props = {
    open: boolean;
    onClose: () => void;
    onSaved: () => void;
    preset?: { partNumber?: string; batchNumber?: string; serialNumber?: string };
};

type PendingItem = {
    id: string;
    partNumber: string;
    batchSage: string;
    serialNumber: string;
    qty: number;
    note?: string;
    projectDisplay: string; // pour afficher dans la liste (optionnel mais utile)
};

const toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true,
});

function norm(v: string) {
    return (v ?? "").trim();
}

function safeNum(v: string) {
    const n = Number(v);
    return Number.isFinite(n) ? n : NaN;
}

function uuid() {
    // crypto.randomUUID pas toujours dispo sur vieux navigateurs
    // @ts-ignore
    return (crypto?.randomUUID?.() as string) ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function ConsumeDialog({ open, onClose, onSaved, preset }: Props) {
    const partRef = useRef<HTMLInputElement | null>(null);
    const batchRef = useRef<HTMLInputElement | null>(null);
    const serialRef = useRef<HTMLInputElement | null>(null);
    const qtyRef = useRef<HTMLInputElement | null>(null);
    const restRef = useRef<HTMLInputElement | null>(null);

    const [partNumber, setPartNumber] = useState("");
    const [batchNumber, setBatchNumber] = useState("");
    const [serialNumber, setSerialNumber] = useState("");

    // ✅ Projet auto depuis ComponentType
    const [projectCode, setProjectCode] = useState("");
    const [projectName, setProjectName] = useState("");
    const [projectLoading, setProjectLoading] = useState(false);

    // ✅ EXACTEMENT le texte à afficher ET à envoyer
    const projectDisplay = useMemo(() => {
        const c = projectCode.trim();
        const n = projectName.trim();
        if (c && n) return `${c} — ${n}`;
        if (c) return c;
        if (n) return n;
        return "";
    }, [projectCode, projectName]);

    const [stock, setStock] = useState<StockItem | null>(null);
    const [lookupLoading, setLookupLoading] = useState(false);

    const [qty, setQty] = useState<string>("");
    const [rest, setRest] = useState<string>("");
    const [restDirty, setRestDirty] = useState(false);

    const [note, setNote] = useState("");
    const [saving, setSaving] = useState(false);

    // ✅ NEW: liste “douche”
    const [pending, setPending] = useState<PendingItem[]>([]);

    const pn = norm(partNumber);
    const bn = norm(batchNumber);
    const sn = norm(serialNumber);

    // init ouverture modal
    useEffect(() => {
        if (!open) return;

        setPartNumber(preset?.partNumber || "");
        setBatchNumber(preset?.batchNumber || "");
        setSerialNumber(preset?.serialNumber || "");

        setProjectCode("");
        setProjectName("");
        setProjectLoading(false);

        setStock(null);
        setQty("");
        setRest("");
        setRestDirty(false);

        setNote("");
        setSaving(false);

        // ✅ reset liste
        setPending([]);

        setTimeout(() => {
            if (preset?.partNumber) serialRef.current?.focus();
            else partRef.current?.focus();
        }, 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, preset?.partNumber, preset?.batchNumber, preset?.serialNumber]);

    // ✅ Charge projet depuis ComponentType (par PN)
    async function loadProjectFromComponentType(pnValue: string) {
        setProjectLoading(true);
        try {
            const ct: ComponentTypeResponse = await getComponentType(pnValue);

            const code = (ct.projectCode ?? "").trim();
            const name = (ct.projectName ?? "").trim();

            setProjectCode(code);
            setProjectName(name);

            if (!code && !name) {
                toast.fire({ icon: "warning", title: "Aucun projet lié à ce Component Type." });
            }
        } catch {
            setProjectCode("");
            setProjectName("");
            toast.fire({ icon: "warning", title: "Impossible de charger le projet depuis Component Type." });
        } finally {
            setProjectLoading(false);
        }
    }

    // lookup auto PN+BN+SN
    useEffect(() => {
        if (!open) return;

        // reset values liés à l'article
        setStock(null);
        setQty("");
        setRest("");
        setRestDirty(false);

        setProjectCode("");
        setProjectName("");
        setProjectLoading(false);

        if (!pn || !bn || !sn) return;

        const t = setTimeout(async () => {
            try {
                setLookupLoading(true);

                const res = await http.get<StockItem>("/api/stock/lookup", {
                    // ton backend attend batchNumber mais utilise batch_sage en DB
                    params: { partNumber: pn, batchNumber: bn, serialNumber: sn },
                });

                setStock(res.data);
                setQty("");
                setRest(String(res.data.remainingQty));
                setRestDirty(false);

                // ✅ Projet auto depuis ComponentType (PN)
                await loadProjectFromComponentType(pn);

                toast.fire({ icon: "success", title: "Article chargé. Quantité restante renseignée." });
                qtyRef.current?.focus();
            } catch (e: any) {
                setStock(null);
                setQty("");
                setRest("");
                setRestDirty(false);

                setProjectCode("");
                setProjectName("");
                setProjectLoading(false);

                Swal.fire({
                    icon: "error",
                    title: "Recherche échouée",
                    text: e?.response?.data?.error || "Article introuvable / déjà consommé",
                });

                serialRef.current?.focus();
                serialRef.current?.select?.();
            } finally {
                setLookupLoading(false);
            }
        }, 250);

        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, pn, bn, sn]);

    // auto calc du reste si pas modifié manuellement
    useEffect(() => {
        if (!stock) return;
        if (restDirty) return;

        const q = qty === "" ? NaN : Number(qty);
        if (!Number.isFinite(q) || q < 0) return;

        const expected = stock.remainingQty - q;
        if (Number.isFinite(expected)) setRest(String(expected));
    }, [qty, stock, restDirty]);

    const qNum = qty === "" ? NaN : Number(qty);
    const isQtyTooHigh = !!stock && Number.isFinite(qNum) && qNum > stock.remainingQty;

    const validation = useMemo(() => {
        if (!pn || !bn || !sn) return { ok: false, msg: "Référence, lot et numéro de série sont obligatoires." };

        if (!stock) {
            return {
                ok: false,
                msg: lookupLoading ? "Chargement de l’article..." : "Saisissez PN + BN + SN pour charger l’article.",
            };
        }

        if (projectLoading) return { ok: false, msg: "Chargement du projet..." };

        // ✅ Projet obligatoire
        if (!projectDisplay.trim()) {
            return { ok: false, msg: "Projet introuvable dans le Component Type." };
        }

        const q = qty === "" ? NaN : Number(qty);
        const r = rest === "" ? NaN : Number(rest);

        if (!Number.isFinite(q) || q <= 0) return { ok: false, msg: "La quantité à consommer doit être > 0." };
        if (!Number.isFinite(r) || r < 0) return { ok: false, msg: "La quantité restante doit être ≥ 0." };

        if (q > stock.remainingQty) {
            return { ok: false, msg: `Erreur : la quantité à consommer dépasse le stock disponible (${stock.remainingQty}).` };
        }

        const expected = stock.remainingQty - q;
        if (Math.abs(r - expected) > 1e-9) {
            return { ok: false, msg: `Quantité restante invalide. Attendu : ${expected}` };
        }

        return { ok: true, msg: "" };
    }, [pn, bn, sn, stock, qty, rest, lookupLoading, projectDisplay, projectLoading]);

    const lastToastRef = useRef<number>(0);
    useEffect(() => {
        if (!stock) return;
        if (validation.ok) return;

        const now = Date.now();
        if (now - lastToastRef.current < 900) return;
        lastToastRef.current = now;

        toast.fire({ icon: "error", title: validation.msg });
    }, [validation.ok, validation.msg, stock]);


    function onEnterFocusNext(
        e: React.KeyboardEvent<HTMLInputElement>,
        next?: React.RefObject<HTMLInputElement | null>
    ) {
        if (e.key === "Enter") {
            e.preventDefault();
            next?.current?.focus();
            next?.current?.select?.();
        }

    }


    function resetForNextItem() {
        setPartNumber("");
        setBatchNumber("");
        setSerialNumber("");

        setProjectCode("");
        setProjectName("");
        setProjectLoading(false);

        setStock(null);
        setQty("");
        setRest("");
        setRestDirty(false);
        setNote("");

        partRef.current?.focus();
    }

    function clearCurrentInputsOnly() {
        setPartNumber("");
        setBatchNumber("");
        setSerialNumber("");

        setProjectCode("");
        setProjectName("");
        setProjectLoading(false);

        setStock(null);
        setQty("");
        setRest("");
        setRestDirty(false);
        setNote("");

        partRef.current?.focus();
    }

    // ✅ NEW: ajouter à la liste “douche”
    function addToList() {
        if (!validation.ok || !stock) {
            Swal.fire({ icon: "error", title: "Saisie invalide", text: validation.msg });
            return;
        }

        // anti doublon dans la liste (même PN+BN+SN)
        const key = `${pn}|${bn}|${sn}`;
        const exists = pending.some((p) => `${p.partNumber}|${p.batchSage}|${p.serialNumber}` === key);
        if (exists) {
            toast.fire({ icon: "warning", title: "Déjà ajouté à la liste." });
            serialRef.current?.focus();
            serialRef.current?.select?.();
            return;
        }

        const q = safeNum(qty);
        if (!Number.isFinite(q) || q <= 0) {
            toast.fire({ icon: "error", title: "Quantité invalide" });
            return;
        }

        setPending((prev) => [
            ...prev,
            {
                id: uuid(),
                partNumber: pn,
                batchSage: bn,
                serialNumber: sn,
                qty: q,
                note: note?.trim() || undefined,
                projectDisplay: projectDisplay.trim(),
            },
        ]);

        toast.fire({ icon: "success", title: "Ajouté à la liste" });

        // on prépare l’item suivant
        clearCurrentInputsOnly();
    }

    async function onConsumeBatch() {
        if (pending.length === 0) {
            toast.fire({ icon: "warning", title: "Aucun produit dans la liste." });
            return;
        }

        const confirm = await Swal.fire({
            icon: "question",
            title: "Valider la consommation (Batch)",
            html:
                `<div style="text-align:left">` +
                `<div><b>Articles:</b> ${pending.length}</div>` +
                `<div style="margin-top:6px">Le système générera <b>1 page PDF par Component Type (CC/SC/FF)</b>.</div>` +
                `</div>`,
            showCancelButton: true,
            confirmButtonText: "Oui, valider",
            cancelButtonText: "Annuler",
            confirmButtonColor: "#16a34a",
        });

        if (!confirm.isConfirmed) return;

        setSaving(true);
        try {
            // ✅ 1) Backend = source de vérité
            const res = await consumeBatch({
                items: pending.map((p) => ({
                    partNumber: p.partNumber,
                    batchSage: p.batchSage,
                    serialNumber: p.serialNumber,
                    qty: p.qty,
                    note: p.note,
                })),
                // consumptionDate: "2026-01-24" // optionnel
            });

            const groups: ConsumeBatchGroup[] = res?.batches ?? [];
            if (!groups.length) {
                throw new Error("Aucun batch renvoyé par le serveur.");
            }

            // ✅ 2) PDF recap multi-pages
            const pdfBlob = await generateConsumptionBatchRecapPdf({
                date: new Date(),
                batches: groups,
            });

            const url = URL.createObjectURL(pdfBlob);
            window.open(url, "_blank");
            setTimeout(() => URL.revokeObjectURL(url), 60_000);

            // ✅ 3) Option : proposer “rouleau entamé” pour chaque item consommé restant>0
            // Ici on n’a pas les StockItemResponse du backend batch (selon ta DTO).
            // Donc on NE PEUT PAS automatiquement imprimer remainder par item sans endpoint supplémentaire.
            // => Solution simple : garder l’impression remainder dans le flow “single” si tu veux.
            // (Si tu veux, on fera un endpoint batch qui renvoie aussi remainingQty par item.)

            await Swal.fire({
                icon: "success",
                title: "Batch enregistré",
                text: `${groups.length} page(s) générée(s) (par Component Type).`,
                timer: 1100,
                showConfirmButton: false,
            });

            setPending([]);
            onSaved();
            resetForNextItem();
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Échec batch",
                text: e?.response?.data?.error || e?.message || "Erreur inconnue",
            });
        } finally {
            setSaving(false);
        }
    }

    if (!open) return null;

    return (
        <div
            className="cd-overlay"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="cd-modal">
                <div className="cd-header">
                    <div>
                        <h3 className="cd-title">Consommation (Coupe)</h3>
                        <div className="cd-sub">
                            Scanner / saisir : PN + BN + SN → puis quantité → <b>Ajouter à la liste</b> →{" "}
                            <b>Valider Batch</b>
                        </div>
                    </div>
                    <button className="cd-close" onClick={onClose}>
                        Fermer
                    </button>
                </div>

                <div className="cd-body">
                    <div className="cd-grid">
                        <div className="cd-field">
                            <label>Référence (PN) *</label>
                            <input
                                ref={partRef}
                                className="cd-input"
                                value={partNumber}
                                onChange={(e) => setPartNumber(e.target.value)}
                                onKeyDown={(e) => onEnterFocusNext(e, batchRef)}
                                placeholder="Scanner ou saisir la référence"
                                autoComplete="off"
                            />
                        </div>

                        <div className="cd-field">
                            <label>Numéro de lot (BN) *</label>
                            <input
                                ref={batchRef}
                                className="cd-input"
                                value={batchNumber}
                                onChange={(e) => setBatchNumber(e.target.value)}
                                onKeyDown={(e) => onEnterFocusNext(e, serialRef)}
                                placeholder="Scanner ou saisir le lot"
                                autoComplete="off"
                            />
                        </div>

                        <div className="cd-field">
                            <label>Numéro de série (SN) *</label>
                            <input
                                ref={serialRef}
                                className="cd-input"
                                value={serialNumber}
                                onChange={(e) => setSerialNumber(e.target.value)}
                                onKeyDown={(e) => onEnterFocusNext(e, qtyRef)}
                                placeholder="Scanner ou saisir le numéro de série"
                                autoComplete="off"
                            />
                        </div>
                    </div>

                    <div className="cd-grid">
                        <div className="cd-field">
                            <label>Qté en stock (auto)</label>
                            <input
                                className="cd-input cd-input-readonly"
                                value={stock?.remainingQty ?? ""}
                                readOnly
                                placeholder={lookupLoading ? "Chargement..." : "Auto après scan"}
                            />
                        </div>

                        <div className="cd-field">
                            <label>Qté à consommer *</label>
                            <input
                                ref={qtyRef}
                                className="cd-input"
                                value={qty}
                                onChange={(e) => setQty(e.target.value)}
                                onKeyDown={(e) => onEnterFocusNext(e, restRef)}
                                type="number"
                                step="0.01"
                                placeholder="Saisir la quantité consommée"
                                disabled={!stock}
                            />

                            {isQtyTooHigh && (
                                <div className="cd-alert" style={{ marginTop: 8 }}>
                                    <b>Erreur :</b> quantité à consommer &gt; stock disponible ({stock?.remainingQty}).
                                    <br />
                                    Corrige la quantité pour pouvoir ajouter.
                                </div>
                            )}
                        </div>

                        <div className="cd-field">
                            <label>Reste (manuel) *</label>
                            <input
                                ref={restRef}
                                className="cd-input"
                                value={rest}
                                onChange={(e) => {
                                    setRestDirty(true);
                                    setRest(e.target.value);
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        addToList();
                                    }
                                }}
                                type="number"
                                step="0.01"
                                placeholder="Saisir la quantité restante"
                                disabled={!stock}
                            />
                        </div>
                    </div>

                    {/* ✅ Projet auto */}
                    <div className="cd-field">
                        <label>Projet *</label>
                        <input
                            className="cd-input cd-input-readonly"
                            value={projectLoading ? "Chargement..." : projectDisplay}
                            placeholder="Auto depuis Component Type"
                            readOnly
                        />
                    </div>

                    <div className="cd-field">
                        <label>Note (optionnel)</label>
                        <input
                            className="cd-input"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Note optionnelle"
                            disabled={!stock}
                        />
                    </div>

                    {!validation.ok && stock && !isQtyTooHigh && (
                        <div className="cd-alert">
                            <b>Validation :</b> {validation.msg}
                        </div>
                    )}

                    {/* ✅ Liste “douche” */}
                    {pending.length > 0 && (
                        <div className="cd-pending">
                            <div className="cd-pending-title">
                                Produits à consommer ({pending.length})
                            </div>

                            <div className="cd-pending-table">
                                <div className="cd-pending-row cd-pending-head">
                                    <span>PN</span>
                                    <span>Batch</span>
                                    <span>SN</span>
                                    <span>Qty</span>
                                    <span></span>
                                </div>

                                {pending.map((p) => (
                                    <div key={p.id} className="cd-pending-row">
                                        <span>{p.partNumber}</span>
                                        <span>{p.batchSage}</span>
                                        <span>{p.serialNumber}</span>
                                        <span>{p.qty}</span>
                                        <button
                                            className="cd-btn-mini"
                                            onClick={() => setPending((x) => x.filter((z) => z.id !== p.id))}
                                            disabled={saving}
                                            title="Retirer"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="cd-actions">
                        <button
                            className="cd-btn cd-btn-primary"
                            onClick={addToList}
                            disabled={!validation.ok || saving}
                            title="Ajoute l’article courant dans la liste"
                        >
                            Ajouter à la liste
                        </button>

                        <button
                            className="cd-btn cd-btn-success"
                            onClick={onConsumeBatch}
                            disabled={pending.length === 0 || saving}
                            title="Consomme toute la liste et génère le PDF recap (1 page par type)"
                        >
                            {saving ? "Traitement..." : "Valider consommation (Batch)"}
                        </button>

                        <button
                            className="cd-btn cd-btn-ghost"
                            onClick={() => setPending([])}
                            disabled={saving || pending.length === 0}
                            title="Vide la liste"
                        >
                            Vider la liste
                        </button>


                        <button className="cd-btn cd-btn-ghost" onClick={resetForNextItem} disabled={saving}>
                            Réinitialiser (article suivant)
                        </button>
                    </div>
                </div>

                <div className="cd-footer">
                    {stock ? (
                        <>
                            <span className={`cd-pill ${validation.ok ? "cd-pill-ok" : ""}`}>
                                ● {stock.status === "AVAILABLE" ? "DISPONIBLE" : "CONSOMMÉ"}
                            </span>
                            <span className="cd-kv">
                                Reçu : <span className="cd-muted">{stock.receivedQty}</span>
                            </span>
                            <span className="cd-kv">
                                Restant : <span className="cd-muted">{stock.remainingQty}</span>
                            </span>
                        </>
                    ) : (
                        <span className="cd-muted">En attente de PN + BN + SN…</span>
                    )}
                </div>
            </div>
        </div>
    );
}
