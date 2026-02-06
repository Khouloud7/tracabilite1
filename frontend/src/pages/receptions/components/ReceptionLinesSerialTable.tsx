import React from "react";
import type { ReceptionLineRequest } from "../../../lib/types/receptions";

export default function ReceptionLinesSerialTable({
    lines,
    setLines,
}: {
    lines: ReceptionLineRequest[];
    setLines: (v: ReceptionLineRequest[]) => void;
}) {
    function update(idx: number, key: keyof ReceptionLineRequest, value: any) {
        const copy = [...lines];
        (copy[idx] as any)[key] = value;
        setLines(copy);
    }

    // ✅ Utilisée réellement → plus d’erreur TS6133
    function emptyLine(): ReceptionLineRequest {
        return {
            batchNumber: "",
            serialNumber: "",
            qty: 1,
        };
    }

    function add() {
        setLines([...lines, emptyLine()]);
    }

    function remove(idx: number) {
        const copy = lines.filter((_, i) => i !== idx);
        setLines(copy.length ? copy : [emptyLine()]);
    }

    return (
        <div style={card}>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                }}
            >
                <h4 style={{ margin: 0 }}>Lignes de série</h4>
                <button style={smallBtn} onClick={add}>
                    + Ajouter une ligne
                </button>
            </div>

            <table style={table}>
                <thead>
                    <tr>
                        <th style={th}>Numéro de série</th>
                        <th style={th}>Quantité</th>
                        <th style={th}></th>
                    </tr>
                </thead>
                <tbody>
                    {lines.map((l, idx) => (
                        <tr key={idx}>
                            <td style={td}>
                                <input
                                    style={input}
                                    value={l.serialNumber}
                                    onChange={(e) =>
                                        update(idx, "serialNumber", e.target.value)
                                    }
                                    placeholder="Ex: SN000001"
                                />
                            </td>

                            <td style={td}>
                                <input
                                    style={input}
                                    type="number"
                                    value={l.qty}
                                    min={1}
                                    onChange={(e) =>
                                        update(idx, "qty", Number(e.target.value))
                                    }
                                />
                            </td>

                            <td style={td}>
                                <button
                                    style={dangerBtn}
                                    onClick={() => remove(idx)}
                                >
                                    Supprimer
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div style={{ color: "#6b7280", marginTop: 8 }}>
                Note : le backend valide que la quantité totale doit correspondre
                à la somme des lignes.
            </div>
        </div>
    );
}

const card: React.CSSProperties = {
    padding: 12,
    border: "1px solid #e5e7eb",
    borderRadius: 12,
};

const table: React.CSSProperties = {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: 10,
};

const th: React.CSSProperties = {
    textAlign: "left",
    padding: 10,
    borderBottom: "1px solid #e5e7eb",
    color: "#6b7280",
};

const td: React.CSSProperties = {
    padding: 10,
    borderBottom: "1px solid #f3f4f6",
};

const input: React.CSSProperties = {
    width: "100%",
    padding: "10px 10px",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
};

const smallBtn: React.CSSProperties = {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
    background: "white",
};

const dangerBtn: React.CSSProperties = {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #ef4444",
    background: "white",
};
