import type {StockItem} from "./ConsumeDialog";

type Props = {
    items: StockItem[];
    loading: boolean;

    onConsume: (it: StockItem) => void;
    onOpenPdf: (it: StockItem) => void;

    canConsume: boolean; // CUTTING/ADMIN
    canPrint: boolean;   // ✅ CUTTING فقط (et optionnel ADMIN selon StockPage)

    // ✅ pagination
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    onPrev: () => void;
    onNext: () => void;
};

export default function StockTable({
                                       items,
                                       loading,
                                       onConsume,
                                       onOpenPdf,
                                       canConsume,
                                       canPrint,
                                       page,
                                       pageSize,
                                       totalItems,
                                       totalPages,
                                       onPrev,
                                       onNext,
                                   }: Props) {
    const safeItems = Array.isArray(items) ? items : [];

    const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
    const end = Math.min(page * pageSize, totalItems);

    return (
        <div className="stk-card">
            <div className="stk-card-body">
                <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap"
                }}>
                    <div style={{fontWeight: 950, color: "#0f172a"}}>
                        Articles en stock {loading ? "(chargement...)" : `(${totalItems})`}
                    </div>

                    {/* ✅ Pagination controls */}
                    <div className="stk-actions" style={{gap: 8}}>
                        <span className="stk-badge">
                            {start}-{end} / {totalItems}
                        </span>

                        <button className="stk-btn stk-btn-dark" onClick={onPrev} disabled={loading || page <= 1}>
                            Précédent
                        </button>

                        <span className="stk-badge">
                            Page {page} / {totalPages}
                        </span>

                        <button className="stk-btn stk-btn-dark" onClick={onNext}
                                disabled={loading || page >= totalPages}>
                            Suivant
                        </button>
                    </div>
                </div>

                <div className="stk-divider"/>

                <div className="stk-tableWrap">
                    <table className="stk-table">
                        <thead>
                        <tr>
                            <th className="stk-th">Référence</th>
                            <th className="stk-th">Lot</th>
                            <th className="stk-th">Série</th>
                            <th className="stk-th">Reçu</th>
                            <th className="stk-th">Restant</th>
                            <th className="stk-th">Statut</th>
                            <th className="stk-th">Actions</th>
                        </tr>
                        </thead>

                        <tbody>
                        {!loading && safeItems.length === 0 && (
                            <tr>
                                <td colSpan={7} className="stk-td" style={{textAlign: "center"}}>
                                    Aucun article trouvé.
                                </td>
                            </tr>
                        )}

                        {safeItems.map((it) => {
                            const canConsumeThis = canConsume && it.status === "AVAILABLE" && it.remainingQty > 0;

                            // ✅ Impression : seulement si canPrint = true (donc CUTTING uniquement)
                           // const canPrintThis = canPrint; // tu peux ajouter d'autres conditions si besoin
                            const canPrintThis = canPrint && (it.remainingQty ?? 0) > 0;

                            return (
                                <tr key={it.id} className="stk-row">
                                    <td className="stk-td">{it.partNumber}</td>
                                    <td className="stk-td">{it.batchSage}</td>
                                    <td className="stk-td">{it.serialNumber}</td>
                                    <td className="stk-td">{it.receivedQty}</td>
                                    <td className="stk-td">{it.remainingQty}</td>
                                    <td className="stk-td">
                                        <span className={`stk-pill ${it.status === "AVAILABLE" ? "stk-pill-available" : "stk-pill-consumed"}`}>{it.status === "AVAILABLE" ? "DISPONIBLE" : "CONSOMMÉ"}
                                        </span>
                                    </td>

                                    <td className="stk-td">
                                        <div className="stk-actions">
                                            {canConsume && (
                                                <button
                                                    className="stk-btn stk-btn-dark"
                                                    onClick={() => onConsume(it)}
                                                    disabled={!canConsumeThis}
                                                >
                                                    Consommer
                                                </button>
                                            )}

                                            {/* ✅ LOGISTICS ne verra jamais ce bouton */}
                                            {canPrintThis && (
                                                <button
                                                    className="stk-btn stk-btn-primary"
                                                    onClick={() => onOpenPdf(it)}
                                                >
                                                    Imprimer
                                                </button>
                                            )}

                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>

                {/* Optionnel: répéter la pagination en bas */}
                {totalPages > 1 && (
                    <div style={{display: "flex", justifyContent: "flex-end", marginTop: 10}}>
                        <div className="stk-actions" style={{gap: 8}}>
                            <button className="stk-btn stk-btn-dark" onClick={onPrev} disabled={loading || page <= 1}>
                                Précédent
                            </button>
                            <span className="stk-badge">
                                Page {page} / {totalPages}
                            </span>
                            <button className="stk-btn stk-btn-dark" onClick={onNext}
                                    disabled={loading || page >= totalPages}>
                                Suivant
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
