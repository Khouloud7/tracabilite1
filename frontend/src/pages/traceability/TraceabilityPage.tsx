// src/pages/traceability/TraceabilityPage.tsx
import React, { useEffect, useMemo, useState } from "react";
import PageHeader from "../../components/shared/PageHeader";
import Loader from "../../components/shared/Loader";
import ErrorState from "../../components/shared/ErrorState";
import TraceabilityFilters from "./components/TraceabilityFilters";
import TraceabilityTable from "./components/TraceabilityTable";
import { latestTraceability, searchTraceability } from "../../lib/api/traceability.api";
import { getErrorMessage } from "../../lib/api/http";
import type { TraceabilityLogResponse } from "../../lib/types/traceability";

export default function TraceabilityPage() {
    const [partNumber, setPartNumber] = useState("");
    const [batchNumber, setBatchNumber] = useState("");
    const [serialNumber, setSerialNumber] = useState("");

    const [data, setData] = useState<TraceabilityLogResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // ✅ Recherche activée si au moins 1 champ est rempli
    const canSearch = useMemo(() => {
        return [partNumber, batchNumber, serialNumber].some((v) => v.trim().length > 0);
    }, [partNumber, batchNumber, serialNumber]);

    // ✅ À l’ouverture: afficher les derniers logs
    async function loadLatest() {
        try {
            setError(null);
            setLoading(true);
            const logs = await latestTraceability();
            setData(logs);
        } catch (e) {
            setData([]);
            setError(getErrorMessage(e));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadLatest();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ✅ Recherche avec 1/2/3 champs
    async function search() {
        // Si l’utilisateur clique Rechercher sans filtres → afficher "derniers logs"
        if (!canSearch) {
            return loadLatest();
        }

        try {
            setError(null);
            setLoading(true);

            const logs = await searchTraceability({
                partNumber: partNumber.trim() || undefined,
                batchNumber: batchNumber.trim() || undefined,
                serialNumber: serialNumber.trim() || undefined,
            });

            setData(logs);
        } catch (e) {
            setData([]);
            setError(getErrorMessage(e));
        } finally {
            setLoading(false);
        }
    }

    // ✅ Reset champs + réafficher les derniers logs
    function reset() {
        setPartNumber("");
        setBatchNumber("");
        setSerialNumber("");
        setError(null);
        loadLatest();
    }

    const hasResults = data.length > 0;

    return (
        <div style={styles.page}>
            <PageHeader title="Traçabilité" subtitle="Rechercher les logs par référence / lot / série." />

            <div style={styles.card}>
                <div style={styles.cardTop}>
                    <div>
                        <div style={styles.cardTitle}>Recherche</div>
                        <div style={styles.cardSub}>Choisissez un ou plusieurs filtres.</div>
                    </div>

                    <span style={styles.badge}>
                        🔎 {hasResults ? `${data.length} ligne(s)` : "Aucun résultat pour l’instant"}
                    </span>
                </div>

                <div style={{ height: 10 }} />

                <TraceabilityFilters
                    partNumber={partNumber}
                    setPartNumber={setPartNumber}
                    batchNumber={batchNumber}
                    setBatchNumber={setBatchNumber}
                    serialNumber={serialNumber}
                    setSerialNumber={setSerialNumber}
                    onSearch={search}
                    onReset={reset}
                />
            </div>

            <div style={{ height: 14 }} />

            <div style={styles.card}>
                <div style={styles.cardTop}>
                    <div>
                        <div style={styles.cardTitle}>Résultats</div>
                        <div style={styles.cardSub}>
                            {loading
                                ? "Chargement…"
                                : error
                                    ? "Une erreur est survenue."
                                    : hasResults
                                        ? "Logs de traçabilité trouvés."
                                        : "Derniers logs (sans filtre)."}
                        </div>
                    </div>

                    <div style={styles.actions}>
                        <button style={{ ...styles.btn, ...styles.btnGhost }} onClick={reset} disabled={loading} type="button">
                            Réinitialiser
                        </button>

                        <button
                            style={{ ...styles.btn, ...styles.btnPrimary, opacity: loading ? 0.7 : 1 }}
                            onClick={search}
                            disabled={loading}
                            type="button"
                            title={!canSearch ? "Aucun filtre → afficher les derniers logs" : "Rechercher"}
                        >
                            Rechercher
                        </button>
                    </div>
                </div>

                <div style={{ height: 12 }} />

                {loading ? <Loader /> : error ? <ErrorState message={error} /> : <TraceabilityTable data={data} />}
            </div>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    page: { maxWidth: 1120, margin: "0 auto" },
    card: {
        background: "white",
        border: "1px solid rgba(15, 23, 42, 0.08)",
        borderRadius: 18,
        padding: 16,
        boxShadow: "0 18px 40px rgba(2, 6, 23, 0.06)",
    },
    cardTop: {
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
    },
    cardTitle: { fontSize: 14, fontWeight: 950, color: "#0f172a", letterSpacing: "-0.01em" },
    cardSub: { marginTop: 4, fontSize: 12, fontWeight: 800, color: "#64748b" },
    badge: {
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 10px",
        borderRadius: 999,
        background: "rgba(107, 122, 18, 0.12)",
        color: "#3f4a07",
        fontWeight: 950,
        fontSize: 12,
        border: "1px solid rgba(107, 122, 18, 0.25)",
    },
    actions: { display: "flex", gap: 10, flexWrap: "wrap" },
    btn: {
        height: 40,
        padding: "0 14px",
        borderRadius: 16,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        background: "white",
        color: "#0f172a",
        fontWeight: 950,
        cursor: "pointer",
        userSelect: "none",
        transition: "transform .12s ease, opacity .12s ease",
    },
    btnPrimary: {
        background: "linear-gradient(135deg, #6b7a12 0%, #3f4a07 100%)",
        color: "white",
        border: "1px solid rgba(255,255,255,0.2)",
        boxShadow: "0 14px 30px rgba(107, 122, 18, 0.25)",
    },
    btnGhost: { background: "rgba(15, 23, 42, 0.04)" },
};
