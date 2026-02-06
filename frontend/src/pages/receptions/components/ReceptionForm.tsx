import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ComponentTypeResponse } from "../../../lib/types/componentTypes";
import type { CreateReceptionRequest, ReceptionLineRequest } from "../../../lib/types/receptions";

export default function ReceptionForm({
                                          types,
                                          onSubmit,
                                      }: {
    types: ComponentTypeResponse[];
    onSubmit: (payload: CreateReceptionRequest) => void;
}) {
    const [partNumber, setPartNumber] = useState(types[0]?.partNumber || "");
    const [batchSupplier, setBatchSupplier] = useState("");

    const [batchNumber, setBatchNumber] = useState("");
    const [serialNumber, setSerialNumber] = useState("");
    const [qty, setQty] = useState<string>("1");

    const [lines, setLines] = useState<Array<{ serialNumber: string; qty: number }>>([]);

    const partRef = useRef<HTMLSelectElement | null>(null);
    const batchRef = useRef<HTMLInputElement | null>(null);
    const serialRef = useRef<HTMLInputElement | null>(null);

    const selected = useMemo(
        () => types.find((x) => x.partNumber === partNumber) || null,
        [types, partNumber]
    );

    // focus PART_NUMBER à l’ouverture
    useEffect(() => {
        partRef.current?.focus();
    }, []);

    // Quand la référence change, reset
    useEffect(() => {
        setBatchNumber("");
        setSerialNumber("");
        setQty("1");
        setLines([]);
        setTimeout(() => batchRef.current?.focus(), 0);
    }, [partNumber]);

    function addLine() {
        const bn = batchNumber.trim();
        const sn = serialNumber.trim();

        if (!partNumber) return alert("Veuillez sélectionner une référence (PART_NUMBER).");
        if (!bn) return alert("Le numéro de lot (BATCH_NUMBER) est obligatoire.");
        if (!sn) return alert("Le numéro de série (SERIAL_NUMBER) est obligatoire.");

        const q = qty.trim() ? Number(qty) : 1;
        if (!Number.isFinite(q) || q <= 0) return alert("La quantité doit être > 0.");

        if (lines.some((l) => l.serialNumber === sn)) {
            return alert(`Numéro de série déjà ajouté : ${sn}`);
        }

        setLines((prev) => [...prev, { serialNumber: sn, qty: q }]);
        setSerialNumber("");
        setQty("1");
        serialRef.current?.focus();
    }

    function removeLine(sn: string) {
        setLines((prev) => prev.filter((x) => x.serialNumber !== sn));
    }

    function submit() {
        const pn = partNumber.trim();
        const bn = batchNumber.trim();

        if (!pn) return alert("La référence (PART_NUMBER) est obligatoire.");
        if (!bn) return alert("Le numéro de lot (BATCH_NUMBER) est obligatoire.");
        if (lines.length === 0) return alert("Ajoutez au moins un numéro de série.");

        const payload: CreateReceptionRequest = {
            partNumber: pn,
            batchSupplier: batchSupplier.trim() ? batchSupplier.trim() : undefined,
            lines: lines.map((l): ReceptionLineRequest => ({
                batchNumber: bn,
                serialNumber: l.serialNumber,
                qty: l.qty === 1 ? undefined : l.qty,
            })),
        };

        onSubmit(payload);

        // reset après enregistrement
        setBatchSupplier("");
        setBatchNumber("");
        setSerialNumber("");
        setQty("1");
        setLines([]);
        partRef.current?.focus();
    }

    return (
        <div style={card}>
            <h3 style={{ marginTop: 0 }}>Créer une réception</h3>

            <div style={grid2}>
                <div>
                    <label style={label}>RÉFÉRENCE (PART_NUMBER)</label>

                    <select
                        ref={partRef}
                        style={input}
                        value={partNumber}
                        onChange={(e) => setPartNumber(e.target.value)}
                    >
                        {types.map((t) => (
                            <option key={t.partNumber} value={t.partNumber}>
                                {t.partNumber}
                            </option>
                        ))}
                    </select>

                    <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
                        La validation du lot/série dépend de la configuration du composant (préfixe + nombre de chiffres).
                    </div>

                    {/* ✅ Infos ComponentType (plus grand) */}
                    {selected && (
                        <div style={infoCard}>
                            <div style={{ display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
                                <div style={{ minWidth: 260 }}>
                                    <div style={infoLabel}>Fournisseur</div>
                                    <div style={infoValue}>{selected.supplier ?? "—"}</div>
                                </div>

                                <div style={{ flex: 1, minWidth: 320 }}>
                                    <div style={infoLabel}>Description</div>
                                    <div style={descValue}>{selected.description ?? "—"}</div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <Field label="Fournisseur du lot (optionnel)" value={batchSupplier} onChange={setBatchSupplier} />
            </div>

            <div style={{ height: 12 }} />

            <div style={grid3}>
                <div>
                    <label style={label}>NUMÉRO DE LOT (BATCH_NUMBER)</label>
                    <input
                        ref={batchRef}
                        style={input}
                        value={batchNumber}
                        onChange={(e) => setBatchNumber(e.target.value)}
                        placeholder="Exemple : BN000123"
                        onKeyDown={(e) => {
                            if (e.key === "Enter") serialRef.current?.focus();
                        }}
                    />
                </div>

                <div>
                    <label style={label}>NUMÉRO DE SÉRIE (SERIAL_NUMBER)</label>
                    <input
                        ref={serialRef}
                        style={input}
                        value={serialNumber}
                        onChange={(e) => setSerialNumber(e.target.value)}
                        placeholder="Exemple : SN000001"
                        onKeyDown={(e) => {
                            if (e.key === "Enter") addLine();
                        }}
                    />
                </div>

                <div>
                    <label style={label}>Quantité (optionnel)</label>
                    <input
                        style={input}
                        type="number"
                        value={qty}
                        onChange={(e) => setQty(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") addLine();
                        }}
                    />
                </div>

                <button style={btnLight} type="button" onClick={addLine}>
                    + Ajouter une ligne
                </button>
            </div>

            <div style={{ marginTop: 12 }}>
                {lines.length === 0 ? (
                    <div style={{ color: "#6b7280" }}>Aucun numéro de série ajouté pour le moment.</div>
                ) : (
                    <div style={listBox}>
                        {lines.map((l) => (
                            <div key={l.serialNumber} style={listRow}>
                                <div>
                                    <div style={{ fontWeight: 600 }}>{l.serialNumber}</div>
                                    <div style={{ fontSize: 12, color: "#6b7280" }}>Quantité : {l.qty}</div>
                                </div>
                                <button style={dangerBtn} type="button" onClick={() => removeLine(l.serialNumber)}>
                                    Supprimer
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div style={{ marginTop: 10, color: "#111827" }}>
                Référence sélectionnée : <b>{selected?.partNumber || "-"}</b> — Lignes : <b>{lines.length}</b>
            </div>

            <button style={btn} onClick={submit}>
                Enregistrer la réception
            </button>
        </div>
    );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
    return (
        <div>
            <label style={label}>{props.label}</label>
            <input
                style={input}
                value={props.value}
                type={props.type || "text"}
                onChange={(e) => props.onChange(e.target.value)}
            />
        </div>
    );
}

/* ================= styles ================= */

const card: React.CSSProperties = { padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 };

const grid2: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 12,
};

const grid3: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "2fr 2fr 1fr 140px",
    gap: 12,
    alignItems: "end",
};

const label: React.CSSProperties = { display: "block", fontSize: 12, color: "#6b7280", marginBottom: 6 };

const input: React.CSSProperties = {
    width: "100%",
    padding: "10px 10px",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
};

const btn: React.CSSProperties = {
    marginTop: 14,
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #111827",
    background: "#111827",
    color: "white",
};

const btnLight: React.CSSProperties = {
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
    background: "white",
};

const listBox: React.CSSProperties = { border: "1px solid #e5e7eb", borderRadius: 10, padding: 10 };

const listRow: React.CSSProperties = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 0",
    borderBottom: "1px solid #f3f4f6",
};

const dangerBtn: React.CSSProperties = {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #ef4444",
    background: "white",
};

/* ✅ BIG supplier + description */

const infoCard: React.CSSProperties = {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    border: "1px solid #e5e7eb",
    background: "#fafafa",
};

const infoLabel: React.CSSProperties = {
    fontSize: 12,
    color: "#6b7280",
    fontWeight: 800,
    marginBottom: 6,
    letterSpacing: 0.2,
};

const infoValue: React.CSSProperties = {
    fontSize: 16,
    fontWeight: 800,
    color: "#111827",
};

const descValue: React.CSSProperties = {
    fontSize: 15,
    fontWeight: 700,
    color: "#111827",
    lineHeight: 1.5,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    maxHeight: 90,
    overflow: "auto",
    paddingRight: 6,
};
