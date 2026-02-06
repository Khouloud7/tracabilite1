import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";

import PageHeader from "../../components/shared/PageHeader";
import Loader from "../../components/shared/Loader";
import ErrorState from "../../components/shared/ErrorState";

import type { ComponentTypeResponse } from "../../lib/types/componentTypes";
import type { CreateReceptionRequest } from "../../lib/types/receptions";

import { listComponentTypes } from "../../lib/api/componentTypes.api";
import { createReception } from "../../lib/api/receptions.api";
import { getErrorMessage } from "../../lib/api/http";

import "./../stock/stock.css";

type ReceptionLine = {
    batchNumber: string;
    serialNumber: string;
    qty?: number;
};

const ACTOR = "MAGASIN";

const toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 1800,
    timerProgressBar: true,
});

// ---------- SCAN detection ----------
const SCAN_DONE_MS = 120; // silence => fin scan
const MAX_SCAN_MS = 350; // durée max “probable scan”
const MIN_SCAN_LEN = 1; // si tes serials peuvent être courts (ex: "6")

function cleanScannerValue(v: string) {
    return v.replace(/[\r\n\t ]+/g, "").trim();
}

function isDigitsOnly(s: string) {
    return /^[0-9]+$/.test(s);
}

function expectedLen(prefix?: string | null, digits?: number | null) {
    const p = (prefix ?? "").trim();
    const d = Number(digits ?? 0);
    if (!d || d <= 0) return null;
    return p.length + d;
}

function validateCodeFR(value: string, prefix: string | null | undefined, digits: number | null | undefined) {
    const v = value.trim();
    const p = (prefix ?? "").trim();
    const d = Number(digits ?? 0);

    if (!v) return "Champ obligatoire";
    if (p && !v.startsWith(p)) return `Doit commencer par "${p}"`;

    if (!d || d <= 0) return ""; // pas de règle => OK

    const rest = p ? v.slice(p.length) : v;
    if (rest.length !== d) return `Doit contenir ${d} chiffres après le préfixe`;
    if (!isDigitsOnly(rest)) return "Chiffres uniquement après le préfixe";
    return "";
}

function validateQtyFR(raw: string) {
    const v = raw.trim();
    if (!v) return ""; // qty optionnel
    const n = Number(v);
    if (!Number.isFinite(n)) return "La quantité doit être un nombre";
    if (n <= 0) return "La quantité doit être > 0";
    return "";
}

export default function ReceptionsPage() {
    const [componentTypes, setComponentTypes] = useState<ComponentTypeResponse[]>([]);
    const [loadingTypes, setLoadingTypes] = useState(true);
    const [typesError, setTypesError] = useState<string | null>(null);

    const [partNumber, setPartNumber] = useState("");
    const selectedCT = useMemo(
        () => componentTypes.find((c) => c.partNumber === partNumber) || null,
        [componentTypes, partNumber]
    );

    // ✅ scan component type (partNumber)
    const [scanPartNumber, setScanPartNumber] = useState("");
    const scanPartRef = useRef<HTMLInputElement | null>(null);
    const scanPartTimerRef = useRef<number | null>(null);
    const scanPartMetaRef = useRef<{ firstAt: number; lastAt: number; changes: number }>({
        firstAt: 0,
        lastAt: 0,
        changes: 0,
    });

    // ✅ qty = manuel
    const [qty, setQty] = useState("1");
    const [qtyErr, setQtyErr] = useState("");

    // ✅ batch scanné une fois puis verrouillé
    const [batchNumber, setBatchNumber] = useState("");
    const [batchErr, setBatchErr] = useState("");

    // ✅ serial scanné à répétition, ajout auto
    const [serialNumber, setSerialNumber] = useState("");
    const [serialErr, setSerialErr] = useState("");

    const [lines, setLines] = useState<ReceptionLine[]>([]);
    const [saving, setSaving] = useState(false);

    // refs focus
    const partRef = useRef<HTMLSelectElement | null>(null);
    const batchRef = useRef<HTMLInputElement | null>(null);
    const serialRef = useRef<HTMLInputElement | null>(null);

    // scan timers + meta
    const batchTimerRef = useRef<number | null>(null);
    const serialTimerRef = useRef<number | null>(null);

    const batchMetaRef = useRef<{ firstAt: number; lastAt: number; changes: number }>({
        firstAt: 0,
        lastAt: 0,
        changes: 0,
    });
    const serialMetaRef = useRef<{ firstAt: number; lastAt: number; changes: number }>({
        firstAt: 0,
        lastAt: 0,
        changes: 0,
    });

    const lastAddedKeyRef = useRef<string>("");

    function isProbablyScan(meta: { firstAt: number; lastAt: number; changes: number }, value: string) {
        const v = value.trim();
        if (v.length < MIN_SCAN_LEN) return false;

        // cas “coller”
        if (meta.changes <= 1) return true;

        const duration = meta.lastAt - meta.firstAt;
        return duration > 0 && duration <= MAX_SCAN_MS;
    }

    const isDuplicate = (bn: string, sn: string) => {
        const key = `${bn.trim()}|${sn.trim()}`.toLowerCase();
        return lines.some((l) => `${l.batchNumber}|${l.serialNumber}`.toLowerCase() === key);
    };

    async function loadTypes() {
        try {
            setTypesError(null);
            setLoadingTypes(true);
            const data = await listComponentTypes();
            setComponentTypes(Array.isArray(data) ? data : []);
            if (Array.isArray(data) && data.length > 0 && !partNumber) {
                setPartNumber(data[0].partNumber);
            }
        } catch (e: any) {
            const msg = getErrorMessage(e);
            setTypesError(msg);
            toast.fire({ icon: "error", title: msg || "Impossible de charger les types de composants" });
        } finally {
            setLoadingTypes(false);
            setTimeout(() => {
                // priorité au scan composant
                scanPartRef.current?.focus();
            }, 0);
        }
    }

    useEffect(() => {
        loadTypes();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // validation instantanée
    useEffect(() => {
        if (!selectedCT) {
            setBatchErr("");
            setSerialErr("");
            setQtyErr("");
            return;
        }
        setQtyErr(validateQtyFR(qty));
        setBatchErr(batchNumber ? validateCodeFR(batchNumber, selectedCT.batchPrefix, selectedCT.batchDigits) : "");
        setSerialErr(serialNumber ? validateCodeFR(serialNumber, selectedCT.serialPrefix, selectedCT.serialDigits) : "");
    }, [qty, batchNumber, serialNumber, selectedCT]);

    function onChangePart(pn: string) {
        setPartNumber(pn);
        setLines([]);
        setBatchNumber("");
        setSerialNumber("");

        batchMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };
        serialMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };
        lastAddedKeyRef.current = "";

        setTimeout(() => batchRef.current?.focus(), 0);
    }

    // ===========================
    // scan composant (partNumber) -> auto select
    // ===========================
    function onChangeScanPart(vRaw: string) {
        const v = cleanScannerValue(vRaw);
        setScanPartNumber(v);

        const now = Date.now();
        const m = scanPartMetaRef.current;
        if (!m.firstAt || v.length <= 1) scanPartMetaRef.current = { firstAt: now, lastAt: now, changes: 1 };
        else scanPartMetaRef.current = { ...m, lastAt: now, changes: m.changes + 1 };
    }

    useEffect(() => {
        if (scanPartTimerRef.current) window.clearTimeout(scanPartTimerRef.current);

        const raw = scanPartNumber.trim();
        if (!raw) return;

        scanPartTimerRef.current = window.setTimeout(() => {
            const scanned = raw.trim();
            if (!scanned) return;

            if (!isProbablyScan(scanPartMetaRef.current, scanned)) return;

            const found = componentTypes.find((ct) => ct.partNumber.toLowerCase() === scanned.toLowerCase());

            if (!found) {
                toast.fire({ icon: "error", title: `Référence inconnue : ${scanned}` });
                setScanPartNumber("");
                scanPartMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };
                setTimeout(() => scanPartRef.current?.focus(), 0);
                return;
            }

            onChangePart(found.partNumber);
            toast.fire({ icon: "success", title: `Référence : ${found.partNumber}` });

            setScanPartNumber("");
            scanPartMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };

            setTimeout(() => batchRef.current?.focus(), 0);
        }, SCAN_DONE_MS);

        return () => {
            if (scanPartTimerRef.current) window.clearTimeout(scanPartTimerRef.current);
        };
    }, [scanPartNumber, componentTypes]);

    // ---- batch change + scan finalize -> focus serial ----
    function onChangeBatch(vRaw: string) {
        const v = cleanScannerValue(vRaw);
        setBatchNumber(v);

        const now = Date.now();
        const m = batchMetaRef.current;
        if (!m.firstAt || v.length <= 1) batchMetaRef.current = { firstAt: now, lastAt: now, changes: 1 };
        else batchMetaRef.current = { ...m, lastAt: now, changes: m.changes + 1 };
    }

    useEffect(() => {
        if (!selectedCT) return;
        if (lines.length > 0) return;
        if (batchTimerRef.current) window.clearTimeout(batchTimerRef.current);

        const bnRaw = batchNumber.trim();
        if (!bnRaw) return;

        batchTimerRef.current = window.setTimeout(() => {
            const bn = bnRaw.trim();
            if (!bn) return;

            const needLen = expectedLen(selectedCT.batchPrefix, selectedCT.batchDigits);
            if (needLen !== null && bn.length !== needLen) return;
            if (needLen === null && !isProbablyScan(batchMetaRef.current, bn)) return;

            const bErr = validateCodeFR(bn, selectedCT.batchPrefix, selectedCT.batchDigits);
            setBatchErr(bErr);
            if (bErr) return;

            setTimeout(() => serialRef.current?.focus(), 0);
        }, SCAN_DONE_MS);

        return () => {
            if (batchTimerRef.current) window.clearTimeout(batchTimerRef.current);
        };
    }, [batchNumber, selectedCT, lines.length]);

    // ---- serial change + scan finalize -> auto add line + keep batch+qty ----
    function onChangeSerial(vRaw: string) {
        const v = cleanScannerValue(vRaw);
        setSerialNumber(v);

        const now = Date.now();
        const m = serialMetaRef.current;
        if (!m.firstAt || v.length <= 1) serialMetaRef.current = { firstAt: now, lastAt: now, changes: 1 };
        else serialMetaRef.current = { ...m, lastAt: now, changes: m.changes + 1 };
    }

    useEffect(() => {
        if (!selectedCT) return;
        if (serialTimerRef.current) window.clearTimeout(serialTimerRef.current);

        const snRaw = serialNumber.trim();
        if (!snRaw) return;

        serialTimerRef.current = window.setTimeout(() => {
            const sn = snRaw.trim();
            if (!sn) return;

            const bn = (lines.length > 0 ? lines[0].batchNumber : batchNumber).trim();
            if (!bn) return;

            if (bn.toLowerCase() === sn.toLowerCase()) {
                setSerialErr("Le SERIAL_NUMBER ne doit jamais être égal au BATCH_NUMBER.");
                toast.fire({ icon: "error", title: "Serial invalide (égal au batch)" });
                setSerialNumber("");
                setTimeout(() => serialRef.current?.focus(), 0);
                return;
            }

            const needLen = expectedLen(selectedCT.serialPrefix, selectedCT.serialDigits);
            if (needLen !== null && sn.length !== needLen) return;
            if (needLen === null && !isProbablyScan(serialMetaRef.current, sn)) return;

            const bErr = validateCodeFR(bn, selectedCT.batchPrefix, selectedCT.batchDigits);
            const sErr = validateCodeFR(sn, selectedCT.serialPrefix, selectedCT.serialDigits);

            setBatchErr(bErr);
            setSerialErr(sErr);
            if (bErr || sErr) return;

            if (isDuplicate(bn, sn)) {
                toast.fire({ icon: "error", title: "Doublon" });
                setSerialNumber("");
                setTimeout(() => serialRef.current?.focus(), 0);
                return;
            }

            const qErr = validateQtyFR(qty);
            setQtyErr(qErr);
            if (qErr) return;

            const qtyVal = qty.trim() ? Number(qty.trim()) : undefined;

            const key = `${selectedCT.partNumber}|${bn}|${sn}|${qtyVal ?? ""}`.toLowerCase();
            if (lastAddedKeyRef.current === key) return;
            lastAddedKeyRef.current = key;

            setLines((prev) => [...prev, { batchNumber: bn, serialNumber: sn, qty: qtyVal }]);
            toast.fire({ icon: "success", title: "Ligne ajoutée" });

            setSerialNumber("");
            serialMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };

            setTimeout(() => serialRef.current?.focus(), 0);
        }, SCAN_DONE_MS);

        return () => {
            if (serialTimerRef.current) window.clearTimeout(serialTimerRef.current);
        };
    }, [serialNumber, selectedCT, batchNumber, qty, lines]);

    function removeLine(index: number) {
        setLines((prev) => prev.filter((_, i) => i !== index));
    }

    async function onSaveReception() {
        if (!selectedCT) return toast.fire({ icon: "error", title: "Sélectionnez une référence" });
        if (!batchNumber.trim() && lines.length === 0) return toast.fire({ icon: "error", title: "Batch obligatoire" });
        if (lines.length === 0) return toast.fire({ icon: "error", title: "Ajoutez au moins une ligne" });

        const payload: CreateReceptionRequest = {
            partNumber: selectedCT.partNumber,
            batchSupplier: selectedCT.supplier ?? undefined,
            lines: lines.map((l) => ({
                batchNumber: l.batchNumber,
                serialNumber: l.serialNumber,
                qty: l.qty,
            })),
        };

        try {
            setSaving(true);
            const res = await createReception(payload, ACTOR);
            await Swal.fire("Succès", `Réception enregistrée : ${res.batchSage}`, "success");

            setLines([]);
            setBatchNumber("");
            setSerialNumber("");
            lastAddedKeyRef.current = "";
            batchMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };
            serialMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };

            setTimeout(() => batchRef.current?.focus(), 0);
        } catch (e: any) {
            const msg = getErrorMessage(e);
            if (String(e?.response?.status) === "403") {
                return void Swal.fire("Accès refusé", "Vous n’avez pas accès à la page Réceptions (Magasin).", "error");
            }
            Swal.fire("Échec", msg || "Erreur inconnue", "error");
        } finally {
            setSaving(false);
        }
    }

    if (loadingTypes) return <Loader />;

    if (typesError) {
        return (
            <div className="stk-page">
                <PageHeader title="Réceptions (Magasin)" subtitle="Créer une réception pour une référence." />
                <ErrorState message={typesError} />
                <button className="stk-btn stk-btn-dark" onClick={loadTypes} style={{ width: "fit-content" }}>
                    Réessayer
                </button>
            </div>
        );
    }

    const batchLocked = lines.length > 0;

    return (
        <div className="stk-page">
            <div className="stk-header">
                <div>
                    <h1 className="stk-title">Réceptions</h1>
                    <p className="stk-subtitle">Scan Composant (optionnel) → Batch → Serial (auto-ajout). La quantité est manuelle.</p>
                </div>
                <span className="stk-badge">● MAGASIN</span>
            </div>

            <div className="stk-card">
                <div className="stk-card-body">
                    <div className="stk-grid stk-grid-2">
                        <div className="stk-field">
                            <label>SCAN COMPOSANT (PART_NUMBER)</label>
                            <input
                                ref={scanPartRef}
                                className="stk-input"
                                value={scanPartNumber}
                                onChange={(e) => onChangeScanPart(e.target.value)}
                                placeholder="Scanner la référence composant"
                            />
                            <div className="stk-help">Optionnel — scanner ici pour sélectionner automatiquement la référence.</div>
                        </div>

                        <div className="stk-field">
                            <label>RÉFÉRENCE (PART_NUMBER) — liste</label>
                            <select ref={partRef} className="stk-select" value={partNumber} onChange={(e) => onChangePart(e.target.value)}>
                                <option value="">-- Sélectionner une référence --</option>
                                {componentTypes.map((ct) => (
                                    <option key={ct.partNumber} value={ct.partNumber}>
                                        {ct.partNumber} — {ct.supplier}
                                    </option>
                                ))}
                            </select>
                            <div className="stk-help">Tu peux soit scanner, soit choisir depuis la liste.</div>
                        </div>
                    </div>

                    <div className="stk-divider" />

                    <div className="stk-grid stk-grid-2">
                        <div className="stk-field">
                            <label>FOURNISSEUR / DESCRIPTION</label>

                            {/* ✅ FIX UI: wrap + bigger + no overflow */}
                            <div className="stk-panel" style={fdPanel}>
                                {selectedCT ? (
                                    <>
                                        <div style={fdSupplier}>{selectedCT.supplier || "—"}</div>
                                        <div style={fdDesc}>{selectedCT.description || "-"}</div>
                                    </>
                                ) : (
                                    <div style={{ color: "#64748b", fontWeight: 800 }}>Sélectionnez d’abord une référence</div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="stk-divider" />

                    <div className="stk-grid stk-grid-3">
                        <div className="stk-field">
                            <label>QUANTITÉ (manuel)</label>
                            <input
                                className={`stk-input ${!selectedCT ? "stk-disabled" : ""}`}
                                value={qty}
                                onChange={(e) => setQty(e.target.value)}
                                disabled={!selectedCT}
                                placeholder="Ex: 50"
                            />
                            {qtyErr && <div className="stk-error">{qtyErr}</div>}
                            <div className="stk-help">Ne déclenche aucun passage automatique.</div>
                        </div>

                        <div className="stk-field">
                            <label>NUMÉRO DE LOT (BATCH_NUMBER)</label>
                            <input
                                ref={batchRef}
                                className={`stk-input ${!selectedCT || batchLocked ? "stk-disabled" : ""}`}
                                value={batchNumber}
                                onChange={(e) => onChangeBatch(e.target.value)}
                                disabled={!selectedCT || batchLocked}
                                placeholder="Scanner le batch"
                            />
                            {batchErr && <div className="stk-error">{batchErr}</div>}
                            {batchLocked && <div className="stk-help">Batch verrouillé (déjà utilisé dans les lignes).</div>}
                        </div>

                        <div className="stk-field">
                            <label>NUMÉRO DE SÉRIE (SERIAL_NUMBER)</label>
                            <input
                                ref={serialRef}
                                className={`stk-input ${!selectedCT ? "stk-disabled" : ""}`}
                                value={serialNumber}
                                onChange={(e) => onChangeSerial(e.target.value)}
                                disabled={!selectedCT}
                                placeholder="Scanner les serials (auto-ajout)"
                            />
                            {serialErr && <div className="stk-error">{serialErr}</div>}
                            <div className="stk-help">Chaque scan ici = 1 ligne. Batch/Qty restent. Focus reste ici.</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="stk-card">
                <div className="stk-card-body">
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                        <div style={{ fontWeight: 950, color: "#0f172a" }}>Lignes ({lines.length})</div>
                        <span className="stk-badge">● Lot</span>
                    </div>

                    <div className="stk-divider" />

                    <div className="stk-tableWrap">
                        <table className="stk-table">
                            <thead>
                            <tr>
                                <th className="stk-th">Lot</th>
                                <th className="stk-th">Série</th>
                                <th className="stk-th">Quantité</th>
                                <th className="stk-th" style={{ width: 140 }}></th>
                            </tr>
                            </thead>
                            <tbody>
                            {lines.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="stk-td" style={{ color: "#64748b" }}>
                                        Aucune ligne ajoutée pour le moment
                                    </td>
                                </tr>
                            ) : (
                                lines.map((l, i) => (
                                    <tr key={`${l.batchNumber}-${l.serialNumber}-${i}`} className="stk-row">
                                        <td className="stk-td">{l.batchNumber}</td>
                                        <td className="stk-td">{l.serialNumber}</td>
                                        <td className="stk-td">{l.qty ?? 1}</td>
                                        <td className="stk-td" style={{ textAlign: "right" }}>
                                            <button className="stk-btn" onClick={() => removeLine(i)}>
                                                Supprimer
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                        </table>
                    </div>

                    <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button className="stk-btn stk-btn-primary" onClick={onSaveReception} disabled={lines.length === 0 || saving}>
                            {saving ? "Enregistrement..." : "Enregistrer la réception"}
                        </button>

                        <button
                            className="stk-btn stk-btn-dark"
                            onClick={() => {
                                setLines([]);
                                setBatchNumber("");
                                setSerialNumber("");
                                lastAddedKeyRef.current = "";
                                batchMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };
                                serialMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };
                                setScanPartNumber("");
                                scanPartMetaRef.current = { firstAt: 0, lastAt: 0, changes: 0 };
                                toast.fire({ icon: "success", title: "Réinitialisation effectuée" });
                                setTimeout(() => scanPartRef.current?.focus(), 0);
                            }}
                        >
                            Réinitialiser
                        </button>

                        <button className="stk-btn" onClick={() => serialRef.current?.focus()} style={{ marginLeft: "auto" }}>
                            Focus Série
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ✅ Styles pour FIX Fournisseur/Description */
const fdPanel: React.CSSProperties = {
    padding: "12px 14px",
};

const fdSupplier: React.CSSProperties = {
    fontWeight: 950,
    color: "#0f172a",
    fontSize: 18, // ✅ plus grand
    lineHeight: 1.2,
};

const fdDesc: React.CSSProperties = {
    marginTop: 6,
    color: "#64748b",
    fontWeight: 800,
    fontSize: 15, // ✅ plus grand
    lineHeight: 1.45,

    // ✅ le FIX du débordement (même sans espaces)
    whiteSpace: "normal",
    overflowWrap: "anywhere",
    wordBreak: "break-word",

    // ✅ UI propre
    maxHeight: 72,
    overflowY: "auto",
    paddingRight: 6,
};
