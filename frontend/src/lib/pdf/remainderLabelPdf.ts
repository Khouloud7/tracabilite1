import jsPDF from "jspdf";
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";

export type RemainderLabelData = {
    date: Date;

    project?: string;
    partNumber: string;
    supplier?: string | null;
    description?: string | null;

    largeur?: number | null;
    rotation?: number | null;
    plisMax?: number | null;

    batchNumber: string;
    lotNumber: string;
    remainingQty: number;
};

function fmtQty(n: number) {
    return Number.isFinite(n) ? n.toFixed(2).replace(".", ",") : "";
}

function barcodeDataUrl(value: string, heightPx = 28) {
    const canvas = document.createElement("canvas");
    JsBarcode(canvas, value, {
        format: "CODE128",
        displayValue: false,
        height: heightPx,
        margin: 0,
    });
    return canvas.toDataURL("image/png");
}

function ellipsizeToWidth(doc: jsPDF, text: string, maxWmm: number) {
    const w = doc.getTextWidth(text);
    if (w <= maxWmm) return text;
    let s = text;
    while (s.length > 4 && doc.getTextWidth(s + "…") > maxWmm) {
        s = s.slice(0, -1);
    }
    return s + "…";
}

export async function generateRemainderLabelPdf(data: RemainderLabelData) {
    const doc = new jsPDF({ unit: "mm", format: "a5", orientation: "landscape" });

    const SCALE = 0.7;
    const mm = (v: number) => v * SCALE;
    const fs = (v: number) => v * SCALE;

    // Centered block
    const baseY = 20;
    const contentW = mm(180);
    const pageW = 210;
    const pageH = 148; // A5 landscape height
    const x = (pageW - contentW) / 2;
    const y = baseY;

    // Header blue block
    doc.setFillColor(26, 55, 153);
    doc.rect(x, y, mm(55), mm(18), "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fs(12));
    doc.text("Identification", x + mm(4), y + mm(7));
    doc.text("Rouleau Entamé", x + mm(4), y + mm(14));

    // Date
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(fs(10));
    doc.text(data.date.toLocaleString(), x + mm(120), y - mm(6));

    // =========================
    // Part Number row
    // =========================
    const pnBoxH = mm(16);

    const pnLabelX = x + mm(58);
    const pnLabelY = y;
    const pnLabelW = mm(34);

    doc.setFillColor(26, 55, 153);
    doc.rect(pnLabelX, pnLabelY, pnLabelW, pnBoxH, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fs(9));
    doc.text("Part Number", pnLabelX + pnLabelW / 2, pnLabelY + pnBoxH / 2 + mm(1.2), {
        align: "center",
    });

    const pnBoxX = pnLabelX + pnLabelW + mm(2);
    const pnBoxW = x + mm(180) - pnBoxX;

    doc.setFillColor(26, 55, 153);
    doc.rect(pnBoxX, y, pnBoxW, pnBoxH, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fs(24));

    const pnText = ellipsizeToWidth(doc, data.partNumber, pnBoxW - mm(6));
    doc.text(pnText, pnBoxX + mm(3), y + mm(11.5));

    // =========================
    // Project / Supplier row
    // =========================
    doc.setDrawColor(200);

    doc.setFillColor(26, 55, 153);
    doc.rect(x + mm(58), y + mm(18), mm(22), mm(7), "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fs(10));
    doc.text("Projet", x + mm(69), y + mm(23), { align: "center" });

    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fs(10));

    doc.rect(x + mm(82), y + mm(18), mm(48), mm(7));
    doc.text((data.project ?? "-").toString(), x + mm(84), y + mm(23));

    doc.rect(x + mm(132), y + mm(18), mm(48), mm(7));
    doc.text((data.supplier ?? "-").toString(), x + mm(134), y + mm(23));

    // =========================================================
    // ✅ DESCRIPTION DYNAMIQUE (hauteur + police auto pour tout afficher)
    // =========================================================
    const descX = x;
    const descY = y + mm(28);
    const descW = mm(180);

    // espace dispo max pour la description (avant la zone "metrics + batch + lot + qty")
    // On garde une marge de sécurité en bas.
    const reservedBelow = mm(78); // place approximative nécessaire pour le reste (metrics+batch+lot+qty+barcodes)
    const maxDescH = Math.max(mm(18), pageH - descY - reservedBelow);
    const minDescH = mm(18);

    const descRaw = ((data.description ?? data.partNumber) || "-").toString().trim() || "-";
    const padX = mm(3);
    const padTop = mm(7);
    const padBottom = mm(4);

    // Fonction: calc lignes + hauteur pour une taille de police donnée
    function computeDescLayout(fontSize: number) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(fontSize);

        const maxTextW = descW - padX * 2;
        const lines = doc.splitTextToSize(descRaw, maxTextW);

        // line height (mm) approx = fontSize * 0.35 (works well in jsPDF mm)
        const lineH = fontSize * 0.35;
        const neededH = padTop + padBottom + lines.length * lineH;

        return { lines, neededH, lineH };
    }

    // On essaie une police "grande", puis on réduit jusqu’à ce que tout rentre dans maxDescH
    let descFont = fs(16);
    let layout = computeDescLayout(descFont);

    // Réduction progressive si overflow
    while (layout.neededH > maxDescH && descFont > fs(9)) {
        descFont -= fs(1);
        layout = computeDescLayout(descFont);
    }

    // Hauteur finale: soit la hauteur requise, soit maxDescH si on veut remplir l'espace
    const descH = Math.min(Math.max(layout.neededH, minDescH), maxDescH);

    // draw box
    doc.setDrawColor(200);
    doc.setFillColor(255, 255, 255);
    doc.rect(descX, descY, descW, descH, "FD");

    // draw text (ALL lines, no slice)
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(descFont);
    doc.text(layout.lines, descX + padX, descY + padTop);

    // =========================
    // Everything below (shifted dynamically)
    // =========================
    const afterDescY = descY + descH + mm(8);

    // Metrics row
    doc.setFontSize(fs(9));
    doc.setFont("helvetica", "bold");
    doc.setTextColor(26, 55, 153);

    doc.text("LARGEUR", x, afterDescY);
    doc.setTextColor(0, 0, 0);
    doc.rect(x + mm(18), afterDescY - mm(4), mm(20), mm(6));
    doc.text(data.largeur?.toString() ?? "-", x + mm(20), afterDescY);

    doc.setTextColor(26, 55, 153);
    doc.text("Rotation", x + mm(45), afterDescY);
    doc.setTextColor(0, 0, 0);
    doc.rect(x + mm(62), afterDescY - mm(4), mm(20), mm(6));
    doc.text(data.rotation?.toString() ?? "-", x + mm(64), afterDescY);

    doc.setTextColor(26, 55, 153);
    doc.text("PLIS_max", x + mm(90), afterDescY);
    doc.setTextColor(0, 0, 0);
    doc.rect(x + mm(110), afterDescY - mm(4), mm(20), mm(6));
    doc.text(data.plisMax?.toString() ?? "-", x + mm(112), afterDescY);

    // Batch number
    const batchY = afterDescY + mm(16);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(fs(11));
    doc.setTextColor(0, 0, 0);
    doc.text("BATCH_number", x, batchY);
    doc.rect(x + mm(45), batchY - mm(5), mm(70), mm(10));
    doc.setFontSize(fs(14));
    doc.text(data.batchNumber, x + mm(48), batchY + mm(2));

    const bnBarcode = barcodeDataUrl(data.batchNumber, Math.round(28 * SCALE));
    doc.addImage(bnBarcode, "PNG", x + mm(45), batchY + mm(4), mm(70), mm(12));

    // Lot number
    const lotY = batchY + mm(26);

    doc.setFontSize(fs(11));
    doc.text("Lot_Number", x, lotY);
    doc.rect(x + mm(45), lotY - mm(5), mm(70), mm(10));
    doc.setFontSize(fs(14));
    doc.text(data.lotNumber, x + mm(48), lotY + mm(2));

    const snBarcode = barcodeDataUrl(data.lotNumber, Math.round(28 * SCALE));
    doc.addImage(snBarcode, "PNG", x + mm(45), lotY + mm(4), mm(70), mm(12));

    // Qty remaining
    const qtyY = lotY + mm(26);

    doc.setFontSize(fs(11));
    doc.text("Qte", x, qtyY);
    doc.rect(x + mm(45), qtyY - mm(5), mm(70), mm(10));
    doc.setFontSize(fs(14));
    doc.text(fmtQty(data.remainingQty), x + mm(48), qtyY + mm(2));

    // QR code
    const qrPayload = `PN=${data.partNumber}|BN=${data.batchNumber}|SN=${data.lotNumber}|REST=${data.remainingQty}`;
    const qrDataUrl = await QRCode.toDataURL(qrPayload, { margin: 1, width: 220 });
    doc.addImage(qrDataUrl, "PNG", x + mm(125), batchY + mm(6), mm(35), mm(35));

    return doc.output("blob");
}
