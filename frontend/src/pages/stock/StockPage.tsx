// src/pages/stock/StockPage.tsx
import {useEffect, useMemo, useState} from "react";
import Swal from "sweetalert2";

import ConsumeDialog, {type StockItem} from "./components/ConsumeDialog";
import StockFilters from "./components/StockFilters";
import StockTable from "./components/StockTable";

import {useAuth} from "../../auth/AuthContext";
import {http} from "../../lib/api/http";
import {useDebouncedValue} from "../../lib/hooks/useDebouncedValue";

import {getComponentType} from "../../lib/api/componentTypes.api";
import {generateRemainderLabelPdf} from "../../lib/pdf/remainderLabelPdf";
//import { generateConsumedLabelPdf } from "../../lib/pdf/consumedLabelPdf";

import "./stock.css";

type LastConsumeTrace = {
    project: string | null;
    eventType: string;
    createdAt: string;
    deltaQty: number | null;
    remainingQty: number | null;
};

export default function StockPage() {
    const {role} = useAuth();

    const canConsume = role === "CUTTING" || role === "ADMIN";

    // ✅ Impression: CUTTING فقط (اختياري: admin معاه)
    const canPrint = role === "CUTTING" || role === "ADMIN";
    // const canPrint = role === "CUTTING"; // ✅ إذا تحب CUTTING فقط بدون ADMIN

    const [partNumber, setPartNumber] = useState("");
    const [status, setStatus] = useState<"" | "AVAILABLE" | "CONSUMED">("");

    const [itemsAll, setItemsAll] = useState<StockItem[]>([]);
    const [loading, setLoading] = useState(false);

    const partNumberDebounced = useDebouncedValue(partNumber, 250);

    const [consumeOpen, setConsumeOpen] = useState(false);
    const [consumePreset, setConsumePreset] = useState<{
        partNumber?: string;
        batchNumber?: string;
        serialNumber?: string;
    }>({});

    // ✅ Pagination
    const PAGE_SIZE = 12;
    const [page, setPage] = useState(1);

    async function refreshFromApi() {
        try {
            setLoading(true);
            const res = await http.get<StockItem[]>("/api/stock");
            setItemsAll(Array.isArray(res.data) ? res.data : []);
            setPage(1);
        } catch (e: any) {
            setItemsAll([]);
            Swal.fire({
                icon: "error",
                title: "Chargement impossible",
                text: e?.response?.data?.error || "Impossible de charger le stock.",
            });
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        refreshFromApi();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filteredItems = useMemo(() => {
        const q = partNumberDebounced.trim().toLowerCase();

        return itemsAll.filter((it) => {
            const matchText =
                !q ||
                (it.partNumber ?? "").toLowerCase().includes(q) ||
                (it.batchSage ?? "").toLowerCase().includes(q) ||
                (it.serialNumber ?? "").toLowerCase().includes(q);

            const matchStatus = !status || it.status === status;
            return matchText && matchStatus;
        });
    }, [itemsAll, partNumberDebounced, status]);

    useEffect(() => {
        setPage(1);
    }, [partNumberDebounced, status]);

    const totalPages = useMemo(() => {
        const n = Math.ceil(filteredItems.length / PAGE_SIZE);
        return Math.max(1, n);
    }, [filteredItems.length]);

    const pageItems = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return filteredItems.slice(start, start + PAGE_SIZE);
    }, [filteredItems, page]);

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    function openNewConsumption() {
        setConsumePreset({});
        setConsumeOpen(true);
    }

    function openConsumptionFromRow(it: StockItem) {
        setConsumePreset({
            partNumber: it.partNumber,
            batchNumber: it.batchSage,
            serialNumber: it.serialNumber ?? "",
        });
        setConsumeOpen(true);
    }

    async function fetchProjectFromTrace(it: StockItem): Promise<string> {
        const pn = it.partNumber;
        const bn = it.batchSage;
        const sn = it.serialNumber ?? "";

        const res = await http.get<LastConsumeTrace>("/api/traceability/last-consume", {
            params: {partNumber: pn, batchSage: bn, serialNumber: sn},
        });

        const project = (res.data?.project ?? "").trim();
        return project || "—";
    }

    async function openPdfFromRow(it: StockItem) {
        // ✅ sécurité: impression seulement si CUTTING (ou ADMIN si activé)
        if (!canPrint) return;

        try {
            const ct = await getComponentType(it.partNumber);

            let project = "—";
            try {
                project = await fetchProjectFromTrace(it);
            } catch {
                project = "—";
            }

            // ✅ فقط المنتج entamé => PDF Reste
            if (it.remainingQty > 0) {
                const pdfBlob = await generateRemainderLabelPdf({
                    date: new Date(),
                    project,
                    partNumber: it.partNumber,
                    supplier: ct.supplier,
                    description: ct.description,
                    largeur: ct.largeur,
                    rotation: ct.rotation,
                    plisMax: ct.plisMax,
                    batchNumber: it.batchSage,
                    lotNumber: it.serialNumber ?? "",
                    remainingQty: it.remainingQty,
                });

                const url = URL.createObjectURL(pdfBlob);
                window.open(url, "_blank");
                setTimeout(() => URL.revokeObjectURL(url), 60_000);
                return;
            }

            // ✅ consommé => ممنوع طباعة
            Swal.fire({
                icon: "info",
                title: "Impression غير متاحة",
                text: "Vous pouvez فقط imprimer les produits entamés (reste).",
            });
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Génération PDF impossible",
                text: e?.response?.data?.error || "Le PDF n’a pas pu être généré.",
            });
        }
    }

    return (
        <div className="stk-page">
            <div className="stk-header">
                <div>
                    <h1 className="stk-title">Stock</h1>
                    <p className="stk-subtitle">
                        Recherche instantanée (côté front) + filtre par statut. Pagination 12 produits par page.
                    </p>
                </div>
                <span className="stk-badge">● {role ?? "—"}</span>
            </div>

            <StockFilters
                partNumber={partNumber}
                status={status}
                onChange={(v) => {
                    setPartNumber(v.partNumber);
                    setStatus(v.status);
                }}
                onOpenConsume={openNewConsumption}
                onRefresh={refreshFromApi}
            />

            <StockTable
                items={pageItems}
                loading={loading}
                onConsume={openConsumptionFromRow}
                onOpenPdf={openPdfFromRow}
                canConsume={canConsume}
                canPrint={canPrint} // ✅ بدل canViewPdf
                page={page}
                pageSize={PAGE_SIZE}
                totalItems={filteredItems.length}
                totalPages={totalPages}
                onPrev={() => setPage((p) => Math.max(1, p - 1))}
                onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
            />

            <ConsumeDialog
                open={consumeOpen}
                preset={consumePreset}
                onClose={() => setConsumeOpen(false)}
                onSaved={() => {
                    setConsumeOpen(false);
                    refreshFromApi();
                }}
            />
        </div>
    );
}
