import React, { useMemo } from "react";

type Props = {
    partNumber: string;
    setPartNumber: (v: string) => void;

    batchNumber: string;
    setBatchNumber: (v: string) => void;

    serialNumber: string;
    setSerialNumber: (v: string) => void;

    onSearch: () => void;
    onReset: () => void;
};

export default function TraceabilityFilters(props: Props) {
    // ✅ vrai boolean + "au moins 1 champ"
    const canSearch = useMemo(() => {
        return [props.partNumber, props.batchNumber, props.serialNumber].some(
            (v) => v.trim().length > 0
        );
    }, [props.partNumber, props.batchNumber, props.serialNumber]);

    const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();
            if (canSearch) props.onSearch();
        }
    };

    return (
        <div style={styles.wrap}>
            <div style={styles.row}>
                <Field
                    label="Référence (Part Number)"
                    placeholder="ex : PN-001"
                    value={props.partNumber}
                    onChange={props.setPartNumber}
                    onKeyDown={onEnter}
                />

                <Field
                    label="Lot (Batch Number)"
                    placeholder="ex : REC000123"
                    value={props.batchNumber}
                    onChange={props.setBatchNumber}
                    onKeyDown={onEnter}
                />

                <Field
                    label="N° Série (Serial Number)"
                    placeholder="ex : SN-000045"
                    value={props.serialNumber}
                    onChange={props.setSerialNumber}
                    onKeyDown={onEnter}
                />

                <div style={styles.actions}>
                    <button
                        style={{ ...styles.btn, ...styles.btnGhost }}
                        onClick={props.onReset}
                        disabled={!canSearch}
                        type="button"
                    >
                        Reset
                    </button>

                    <button
                        style={{ ...styles.btn, ...styles.btnPrimary, opacity: canSearch ? 1 : 0.6 }}
                        onClick={() => canSearch && props.onSearch()}
                        disabled={!canSearch}
                        type="button"
                        title={!canSearch ? "Remplis au moins un champ" : "Rechercher"}
                    >
                        Rechercher
                    </button>
                </div>
            </div>

            <div style={styles.hint}>
                Astuce : tu peux chercher avec 1, 2, ou 3 champs (Entrée = rechercher).
            </div>
        </div>
    );
}

function Field(props: {
    label: string;
    placeholder: string;
    value: string;
    onChange: (v: string) => void;
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
    return (
        <div style={{ flex: 1, minWidth: 240 }}>
            <label style={styles.label}>{props.label}</label>
            <div style={styles.inputWrap}>
                <span style={styles.icon}>🔎</span>
                <input
                    style={styles.input}
                    value={props.value}
                    // ✅ trim-left optionnel: empêche de commencer par espaces
                    onChange={(e) => props.onChange(e.target.value)}
                    placeholder={props.placeholder}
                    onKeyDown={props.onKeyDown}
                    autoComplete="off"
                />
            </div>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    wrap: {
        borderRadius: 18,
        border: "1px solid rgba(15, 23, 42, 0.08)",
        background: "rgba(255,255,255,0.9)",
        boxShadow: "0 12px 30px rgba(2, 6, 23, 0.05)",
        padding: 16,
    },
    row: {
        display: "flex",
        gap: 14,
        alignItems: "flex-end",
        flexWrap: "wrap",
    },
    label: {
        display: "block",
        fontSize: 12,
        fontWeight: 900,
        color: "#64748b",
        marginBottom: 8,
    },
    inputWrap: {
        display: "flex",
        alignItems: "center",
        gap: 10,
        borderRadius: 16,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        background: "white",
        padding: "10px 12px",
    },
    icon: {
        width: 30,
        height: 30,
        borderRadius: 12,
        display: "grid",
        placeItems: "center",
        background: "rgba(15, 23, 42, 0.04)",
        border: "1px solid rgba(15, 23, 42, 0.06)",
        fontSize: 14,
        flexShrink: 0,
    },
    input: {
        width: "100%",
        border: "none",
        outline: "none",
        fontSize: 13,
        fontWeight: 800,
        color: "#0f172a",
    },
    actions: {
        display: "flex",
        gap: 10,
        flexWrap: "wrap",
    },
    btn: {
        height: 42,
        padding: "0 14px",
        borderRadius: 16,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        background: "white",
        color: "#0f172a",
        fontWeight: 950,
        cursor: "pointer",
        userSelect: "none",
        transition: "transform .12s ease, opacity .12s ease",
        boxShadow: "0 10px 22px rgba(2, 6, 23, 0.06)",
    },
    btnPrimary: {
        background: "linear-gradient(135deg, #6b7a12 0%, #3f4a07 100%)",
        color: "white",
        border: "1px solid rgba(255,255,255,0.2)",
        boxShadow: "0 14px 30px rgba(107, 122, 18, 0.25)",
    },
    btnGhost: {
        background: "rgba(15, 23, 42, 0.04)",
    },
    hint: {
        marginTop: 10,
        fontSize: 12,
        fontWeight: 800,
        color: "#94a3b8",
    },
};
