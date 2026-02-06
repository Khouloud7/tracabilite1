import type { TraceabilityLogResponse } from "../../../lib/types/traceability";

export default function TraceabilityTable({ data }: { data: TraceabilityLogResponse[] }) {
    if (data.length === 0) {
        return <div style={{ color: "#64748b", fontWeight: 800 }}>Aucun log trouvé.</div>;
    }

    return (
        <div style={styles.tableWrap}>
            <table style={styles.table}>
                <thead>
                <tr>
                    <th style={styles.th}>Date</th>
                    <th style={styles.th}>Type</th>
                    <th style={styles.th}>Part</th>
                    <th style={styles.th}>Lot</th>
                    <th style={styles.th}>N° série</th>
                    <th style={styles.th}>Variation</th>
                    <th style={styles.th}>Restant</th>
                    <th style={styles.th}>Acteur</th>
                    <th style={styles.th}>Note</th>
                </tr>
                </thead>

                <tbody>
                {data.map((x) => {
                    const fullName = x.actorFullName?.trim() || "-";
                    const matricule = x.actorMatricule?.trim() || "-";
                    const role = x.actorRole?.trim() || "-";

                    return (
                        <tr key={x.id}>
                            <td style={styles.td}>{new Date(x.createdAt).toLocaleString()}</td>
                            <td style={styles.td}>{x.eventType}</td>
                            <td style={styles.td}>{x.partNumber}</td>
                            <td style={styles.td}>{x.batchSage}</td>
                            <td style={styles.td}>{x.serialNumber ?? "-"}</td>
                            <td style={styles.td}>{x.deltaQty}</td>
                            <td style={styles.td}>{x.remainingQty}</td>

                            <td style={styles.td}>
                                <div style={{ fontWeight: 900, color: "#0f172a" }}>{fullName}</div>
                                <div style={{ fontSize: 12, fontWeight: 800, color: "#64748b" }}>
                                    {matricule} • {role}
                                </div>
                            </td>

                            <td style={styles.td}>{x.note ?? "-"}</td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    tableWrap: { overflow: "auto", borderRadius: 16, border: "1px solid rgba(15,23,42,0.08)" },
    table: { width: "100%", borderCollapse: "separate", borderSpacing: 0, background: "white" },
    th: {
        textAlign: "left",
        fontSize: 12,
        fontWeight: 950,
        color: "#334155",
        padding: "12px 12px",
        borderBottom: "1px solid rgba(15,23,42,0.08)",
        background: "rgba(15,23,42,0.02)",
        position: "sticky",
        top: 0,
        zIndex: 1,
    },
    td: {
        fontSize: 13,
        fontWeight: 800,
        color: "#0f172a",
        padding: "12px 12px",
        borderBottom: "1px solid rgba(15,23,42,0.06)",
        verticalAlign: "top",
        whiteSpace: "nowrap",
    },
};
