import { useEffect, useMemo, useState } from "react";
import Loader from "../../components/shared/Loader";
import ErrorState from "../../components/shared/ErrorState";
import type { ComponentTypeResponse, CreateComponentTypeRequest } from "../../lib/types/componentTypes";
import { createComponentType, listComponentTypes } from "../../lib/api/componentTypes.api";
import { getErrorMessage } from "../../lib/api/http";
import { toast } from "../../lib/utils/toast";
import ComponentTypesTable from "./components/ComponentTypesTable";
import ComponentTypeCreateModal from "./components/ComponentTypeCreateModal";
import "./component-types.css";

function safeLower(v: any) {
    return typeof v === "string" ? v.toLowerCase() : v == null ? "" : String(v).toLowerCase();
}

export default function ComponentTypesPage() {
    const [items, setItems] = useState<ComponentTypeResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [createOpen, setCreateOpen] = useState(false);

    // ✅ NEW: recherche
    const [query, setQuery] = useState("");

    async function refresh() {
        try {
            setError(null);
            setLoading(true);
            const data = await listComponentTypes();
            setItems(data);
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        refresh();
    }, []);

    async function onCreate(payload: CreateComponentTypeRequest) {
        try {
            await createComponentType(payload);
            toast("Component type created");
            await refresh();
        } catch (e) {
            toast(getErrorMessage(e));
            throw e;
        }
    }

    // ✅ NEW: filtrage (multi-champs)
    const filteredItems = useMemo(() => {
        const q = safeLower(query).trim();
        if (!q) return items;

        return (items ?? []).filter((x) => {
            const hay = [
                x.partNumber,
                x.supplier,
                x.type,
                x.familyName,
                x.projectCode,
                x.projectName,
                x.description,
                x.batchPrefix,
                x.serialPrefix,
                x.imageUrl,
            ]
                .map(safeLower)
                .join(" | ");

            return hay.includes(q);
        });
    }, [items, query]);

    return (
        <div className="ct-page">
            <div className="ct-header">
                <div>
                    <h1 className="ct-title">Component Types</h1>
                    <p className="ct-subtitle">Create and list catalog items (BATCH / SERIAL).</p>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <button className="ct-btn ct-btn-primary" type="button" onClick={() => setCreateOpen(true)}>
                        + Nouveau component type
                    </button>
                    <span className="ct-badge">● Configuration</span>
                </div>
            </div>

            {/* ✅ NEW: SEARCH BAR */}
            {!loading && !error ? (
                <div
                    style={{
                        display: "flex",
                        gap: 10,
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginTop: 10,
                        marginBottom: 10,
                        flexWrap: "wrap",
                    }}
                >
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flex: 1, minWidth: 280 }}>
                        <input
                            className="ct-input"
                            placeholder="Search by part number, supplier, type, family, project, description..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            style={{
                                width: "100%",
                                maxWidth: 520,
                                height: 42,
                                padding: "10px 12px",
                                borderRadius: 12,
                                border: "1px solid rgba(15,23,42,0.15)",
                                outline: "none",
                                fontWeight: 700,
                            }}
                        />

                        {query.trim() ? (
                            <button
                                className="ct-btn ct-btn-dark"
                                type="button"
                                onClick={() => setQuery("")}
                                style={{ height: 42 }}
                            >
                                Clear
                            </button>
                        ) : null}
                    </div>

                    <div style={{ fontSize: 12, fontWeight: 900, color: "#0f172a" }}>
                        Résultats: {filteredItems.length} / {items.length}
                    </div>
                </div>
            ) : null}

            {/* LISTE DIRECT */}
            {loading ? (
                <Loader />
            ) : error ? (
                <ErrorState message={error} />
            ) : (
                <ComponentTypesTable data={filteredItems} onChanged={refresh} />
            )}

            {/* MODAL UNIQUE DE CREATION */}
            <ComponentTypeCreateModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={onCreate} />
        </div>
    );
}
