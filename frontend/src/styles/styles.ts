// src/ui/styles.ts
import type { CSSProperties } from "react";

export const styles = {
    // layout
    page: {
        display: "flex",
        flexDirection: "column",
        gap: 14,
    } as CSSProperties,

    pageTop: {
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
    } as CSSProperties,

    title: {
        margin: 0,
        fontSize: 18,
        fontWeight: 950,
        letterSpacing: "-0.02em",
        color: "#0f172a",
    } as CSSProperties,

    subtitle: {
        margin: "6px 0 0 0",
        fontSize: 12,
        fontWeight: 700,
        color: "#64748b",
    } as CSSProperties,

    // cards
    card: {
        background: "white",
        border: "1px solid rgba(15, 23, 42, 0.08)",
        borderRadius: 18,
        padding: 14,
        boxShadow: "0 18px 40px rgba(2, 6, 23, 0.06)",
    } as CSSProperties,

    cardTitle: {
        margin: 0,
        fontSize: 14,
        fontWeight: 950,
        color: "#0f172a",
    } as CSSProperties,

    cardHint: {
        marginTop: 6,
        fontSize: 12,
        fontWeight: 700,
        color: "#64748b",
    } as CSSProperties,

    // forms
    grid2: {
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: 12,
    } as CSSProperties,

    grid3: {
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: 12,
    } as CSSProperties,

    field: {
        display: "flex",
        flexDirection: "column",
        gap: 6,
    } as CSSProperties,

    label: {
        fontSize: 12,
        fontWeight: 800,
        color: "#64748b",
    } as CSSProperties,

    input: {
        width: "100%",
        padding: "10px 12px",
        borderRadius: 14,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        outline: "none",
        background: "white",
        fontSize: 13,
        fontWeight: 700,
        color: "#0f172a",
    } as CSSProperties,

    readonly: {
        background: "rgba(15, 23, 42, 0.04)",
    } as CSSProperties,

    // buttons
    actions: {
        display: "flex",
        gap: 10,
        flexWrap: "wrap",
        alignItems: "center",
    } as CSSProperties,

    btnPrimary: {
        padding: "10px 14px",
        borderRadius: 16,
        border: "1px solid rgba(255,255,255,0.18)",
        background: "linear-gradient(135deg, #6b7a12 0%, #3f4a07 100%)",
        color: "white",
        fontWeight: 950,
        cursor: "pointer",
        boxShadow: "0 14px 30px rgba(107, 122, 18, 0.28)",
    } as CSSProperties,

    btnSecondary: {
        padding: "10px 14px",
        borderRadius: 16,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        background: "white",
        color: "#0f172a",
        fontWeight: 950,
        cursor: "pointer",
    } as CSSProperties,

    btnDark: {
        padding: "10px 14px",
        borderRadius: 16,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        background: "rgba(15, 23, 42, 0.92)",
        color: "white",
        fontWeight: 950,
        cursor: "pointer",
        boxShadow: "0 12px 28px rgba(2, 6, 23, 0.18)",
    } as CSSProperties,

    // table
    tableWrap: {
        overflowX: "auto",
        borderRadius: 18,
        border: "1px solid rgba(15, 23, 42, 0.08)",
    } as CSSProperties,

    table: {
        width: "100%",
        borderCollapse: "collapse",
        background: "white",
    } as CSSProperties,

    th: {
        textAlign: "left",
        padding: 12,
        fontSize: 12,
        fontWeight: 950,
        color: "#64748b",
        background: "rgba(15, 23, 42, 0.03)",
        borderBottom: "1px solid rgba(15, 23, 42, 0.08)",
        whiteSpace: "nowrap",
    } as CSSProperties,

    td: {
        padding: 12,
        fontSize: 13,
        fontWeight: 750,
        color: "#0f172a",
        borderBottom: "1px solid rgba(15, 23, 42, 0.06)",
        whiteSpace: "nowrap",
    } as CSSProperties,

    // modal
    modalBackdrop: {
        position: "fixed",
        inset: 0,
        background: "rgba(2, 6, 23, 0.55)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 12,
    } as CSSProperties,

    modalCard: {
        width: "min(980px, 100%)",
        background: "white",
        borderRadius: 20,
        border: "1px solid rgba(15, 23, 42, 0.10)",
        boxShadow: "0 30px 70px rgba(2, 6, 23, 0.35)",
        overflow: "hidden",
    } as CSSProperties,
   
    modalHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 10,
        padding: 14,
        background: "linear-gradient(180deg, #ffffff 0%, #fbfcff 100%)",
        borderBottom: "1px solid rgba(15, 23, 42, 0.08)",
    } as CSSProperties,

    modalBody: {
        padding: 14,
        display: "flex",
        flexDirection: "column",
        gap: 12,
    } as CSSProperties,

    modalFooter: {
        padding: 14,
        display: "flex",
        gap: 10,
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "center",
        borderTop: "1px solid rgba(15, 23, 42, 0.08)",
        background: "rgba(15, 23, 42, 0.02)",
    } as CSSProperties,

    alertError: {
        padding: 12,
        borderRadius: 16,
        border: "1px solid rgba(239, 68, 68, 0.25)",
        background: "rgba(239, 68, 68, 0.10)",
        color: "#7f1d1d",
        fontWeight: 850,
        fontSize: 12,
    } as CSSProperties,

    alertInfo: {
        padding: 12,
        borderRadius: 16,
        border: "1px solid rgba(107, 122, 18, 0.22)",
        background: "rgba(107, 122, 18, 0.10)",
        color: "#3f4a07",
        fontWeight: 900,
        fontSize: 12,
    } as CSSProperties,
    
    
};
