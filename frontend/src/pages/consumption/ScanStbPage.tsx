import React, { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../../auth/AuthContext";
import { getBatchByStb } from "../../lib/api/batchConsumptions.api";
import BatchStbDetailsModal from "./BatchStbDetailsModal";

export default function ScanStbPage() {
    const { role } = useAuth();
    const canUse = role === "CUTTING" || role === "ADMIN";

    const inputRef = useRef<HTMLInputElement | null>(null);

    const [stb, setStb] = useState("");
    const [open, setOpen] = useState(false);
    const [selectedStb, setSelectedStb] = useState("");

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    async function tryOpenModal(code: string) {
        const v = (code ?? "").trim();
        if (!v) return;

        if (!canUse) {
            Swal.fire({
                icon: "warning",
                title: "Accès refusé",
                text: "Cette étape est réservée aux rôles CUTTING et ADMIN.",
            });
            return;
        }

        try {
            // ✅ test existence (si OK → modal)
            await getBatchByStb(v);
            setSelectedStb(v);
            setOpen(true);
            setStb("");
            setTimeout(() => inputRef.current?.focus(), 0);
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "STB introuvable",
                text: e?.response?.data?.error || e?.response?.data?.message || "Aucun batch trouvé pour ce STB.",
            });
            setStb("");
            setTimeout(() => inputRef.current?.focus(), 0);
        }
    }

    return (
        <div style={{ padding: 18 }}>
            <div style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <div>
                        <div style={{ fontSize: 22, fontWeight: 950, color: "#0f172a" }}>
                            Scanner un STB
                        </div>
                        <div style={{ color: "#64748b", marginTop: 4 }}>
                            Scanne un code STB pour afficher les détails de la consommation.
                        </div>
                        <div style={{ marginTop: 6, color: "#64748b", fontSize: 12, fontWeight: 800 }}>
                            Rôle: {role ?? "—"}
                        </div>
                    </div>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
                    <input
                        ref={inputRef}
                        value={stb}
                        onChange={(e) => setStb(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                tryOpenModal(stb);
                            }
                        }}
                        placeholder="Scanner / saisir STB… ex: STB240126-001"
                        style={{ ...inp, minWidth: 320, fontFamily: mono, fontWeight: 900 }}
                        autoComplete="off"
                    />

                    <button
                        onClick={() => tryOpenModal(stb)}
                        disabled={!canUse}
                        style={!canUse ? btnDisabled : btnPrimary}
                        title={!canUse ? "Réservé CUTTING / ADMIN" : "Vérifier et afficher"}
                    >
                        Vérifier
                    </button>
                </div>

                <div style={{ marginTop: 10, color: "#64748b", fontSize: 12 }}>
                    Astuce : le lecteur code-barres envoie souvent “Enter” automatiquement.
                </div>
            </div>

            <BatchStbDetailsModal
                open={open}
                onClose={() => {
                    setOpen(false);
                    setTimeout(() => inputRef.current?.focus(), 0);
                }}
                stbCode={selectedStb}
            />
        </div>
    );
}

/* styles */
const mono = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

const card: React.CSSProperties = {
    background: "white",
    border: "1px solid rgba(15,23,42,0.08)",
    borderRadius: 18,
    padding: 16,
    marginTop: 14,
    boxShadow: "rgba(2,6,23,0.06) 0px 18px 40px",
};

const inp: React.CSSProperties = {
    padding: "12px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    outline: "none",
};

const btnBase: React.CSSProperties = {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.12)",
    fontWeight: 950,
    cursor: "pointer",
};

const btnPrimary: React.CSSProperties = {
    ...btnBase,
    background: "rgba(14,165,233,0.12)",
    border: "1px solid rgba(14,165,233,0.35)",
    color: "#075985",
};

const btnDisabled: React.CSSProperties = {
    ...btnBase,
    background: "rgba(148,163,184,0.18)",
    border: "1px solid rgba(148,163,184,0.25)",
    color: "#64748b",
    cursor: "not-allowed",
    opacity: 0.7,
};
