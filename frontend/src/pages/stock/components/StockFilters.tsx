type Props = {
    partNumber: string;
    status: "" | "AVAILABLE" | "CONSUMED";
    onChange: (v: { partNumber: string; status: "" | "AVAILABLE" | "CONSUMED" }) => void;
    onOpenConsume: () => void;
    onRefresh: () => void;
};

export default function StockFilters({ partNumber, status, onChange, onRefresh }: Props) {
    return (
        <div className="stk-card">
            <div className="stk-card-body">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                    <div style={{ fontWeight: 950, color: "#0f172a" }}>Filtres</div>
                    <span className="stk-badge">● Temps réel</span>
                </div>

                <div className="stk-divider" />

                <div className="stk-grid">
                    <div className="stk-field">
                        <label>Recherche (Réf / Lot / Série)</label>
                        <input
                            className="stk-input"
                            value={partNumber}
                            placeholder="Tape ici…"
                            onChange={(e) => onChange({ partNumber: e.target.value, status })}
                        />
                    </div>

                    <div className="stk-field">
                        <label>Statut</label>
                        <select className="stk-select" value={status} onChange={(e) => onChange({ partNumber, status: e.target.value as any })}>
                            <option value="">Tous</option>
                            <option value="AVAILABLE">DISPONIBLE</option>
                            <option value="CONSUMED">CONSOMMÉ</option>
                        </select>
                    </div>

                    <div className="stk-field">
                        <label>Actions</label>
                        <div className="stk-actions">
                            <button className="stk-btn stk-btn-dark" onClick={onRefresh}>
                                Actualiser
                            </button>

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
