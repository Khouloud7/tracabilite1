import jsPDF from "jspdf";
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";

export type ConsumedLabelData = {
    date: Date;

    project: string;
    partNumber: string;
    batchNumber: string;
    serialNumber: string;

    qtyConsumed: number;
    supplier?: string | null;
    description?: string | null;

    componentTypeCode: "CC" | "SC" | "FF" | string;

    // ✅ NEW: celui qui a demandé l'impression (username)
    printedBy?: string | null;
};

function fmtQty(n: number) {
    return Number.isFinite(n) ? n.toFixed(2).replace(".", ",") : "";
}

function barcodeDataUrl(value: string) {
    const canvas = document.createElement("canvas");
    JsBarcode(canvas, value, {
        format: "CODE128",
        displayValue: false,
        height: 42,
        margin: 0,
    });
    return canvas.toDataURL("image/png");
}

/** BatchSage = PN + BN + SN */
function buildBatchSage(pn: string, bn: string, sn: string) {
    return `${(pn ?? "").trim()}${(bn ?? "").trim()}${(sn ?? "").trim()}`;
}

/** ✅ wrap text pour rendre les champs dynamiques */
function wrapText(doc: jsPDF, text: string, maxWmm: number): string[] {
    const t = (text ?? "").toString().trim();
    if (!t) return [];
    return doc.splitTextToSize(t, maxWmm) as unknown as string[];
}

/** ✅ Fit font size (descend la taille jusqu'à ce que ça rentre) */
function fitFontSize(
    doc: jsPDF,
    text: string,
    maxW: number,
    maxFont: number,
    minFont: number,
    fontName: string,
    fontStyle: "normal" | "bold"
) {
    const s = (text ?? "").toString();
    doc.setFont(fontName, fontStyle);
    let size = maxFont;
    doc.setFontSize(size);

    while (size > minFont && doc.getTextWidth(s) > maxW) {
        size -= 0.5;
        doc.setFontSize(size);
    }
    return size;
}

/** ✅ Logos générés (aucun cloudinary) */
function drawComponentLogo(doc: jsPDF, type: string, x: number, y: number) {
    const t = (type ?? "").toUpperCase().trim();

    doc.setDrawColor(255, 0, 0);
    doc.setFillColor(255, 0, 0);
    doc.setTextColor(255, 0, 0);
    doc.setFont("helvetica", "bold");

    const symX = x;
    const symY = y;

    if (t === "CC") {
        doc.triangle(symX - 10, symY - 6, symX + 10, symY - 6, symX, symY + 10, "F");
        doc.setFontSize(22);
        doc.text("CC", symX + 20, symY + 6);
        doc.setTextColor(0, 0, 0);
        return;
    }
    if (t === "SC") {
        // ✅ Hexagone avec doc.lines (compatible partout)
        const r = 10;

        // points (x,y) relatifs au centre (symX,symY)
        const pts: Array<[number, number]> = [
            [-r, 0],
            [-r / 2, -r],
            [r / 2, -r],
            [r, 0],
            [r / 2, r],
            [-r / 2, r],
        ];

        // on convertit en segments relatifs successifs pour doc.lines
        const segs: Array<[number, number]> = [];
        for (let i = 0; i < pts.length; i++) {
            const [x1, y1] = pts[i];
            const [x2, y2] = pts[(i + 1) % pts.length];
            segs.push([x2 - x1, y2 - y1]); // delta
        }

        // point de départ absolu
        const startX = symX + pts[0][0];
        const startY = symY + pts[0][1];

        doc.lines(segs as any, startX, startY, [1, 1], "F", true);

        doc.setFontSize(22);
        doc.text("SC", symX + 20, symY + 6);
        doc.setTextColor(0, 0, 0);
        return;
    }


    if (t === "FF") {
        doc.rect(symX - 10, symY - 8, 20, 16, "F");
        doc.setFontSize(22);
        doc.text("FF", symX + 20, symY + 6);
        doc.setTextColor(0, 0, 0);
        return;
    }

    doc.setFontSize(18);
    doc.text(t || "?", symX, symY);
    doc.setTextColor(0, 0, 0);
}

export async function generateConsumedLabelPdf(data: ConsumedLabelData) {
    const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });

    const PAGE_W = 297;
    const PAGE_H = 210;

    // ✅ SCALE GLOBAL (diminue tout le layout pour être sûr que tout rentre)
    const S = 0.92;
    const W = (v: number) => v * S;
    const H = (v: number) => v * S;

    const M = 12;

    // ✅ safe dynamic strings
    const project = (data.project ?? "").toString().trim() || "—";
    const pn = (data.partNumber ?? "").toString().trim() || "—";
    const bn = (data.batchNumber ?? "").toString().trim() || "—";
    const sn = (data.serialNumber ?? "").toString().trim() || "—";
    const supplier = (data.supplier ?? "-").toString();
    const desc = (data.description ?? "").toString();
    const printedBy = (data.printedBy ?? "—").toString();
    const type = (data.componentTypeCode ?? "").toString();

    const batchSage = buildBatchSage(pn, bn, sn);

    // =========================
    // HEADER (bleu) + texts blancs
    // =========================
    doc.setFillColor(26, 55, 153);
    doc.rect(M, M, PAGE_W - 2 * M, H(18), "F");

    // Titre
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16 * S);
    doc.text("Batch Number Toile Airbag", M + W(6), M + H(12));

    // Date (blanc + gras) à droite
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5 * S);
    doc.text(data.date.toLocaleString(), PAGE_W - M - W(72), M + H(7));

    // ✅ Imprimé par : (username) blanc + gras, dans le header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10 * S);
    // on force la taille si trop long
    fitFontSize(doc, `Imprimé par : ${printedBy}`, W(90), 10 * S, 7.5 * S, "helvetica", "bold");
    doc.text(`Imprimé par : ${printedBy}`, PAGE_W - M - W(95), M + H(14), { maxWidth: W(95) });

    // reset noir après header
    doc.setTextColor(0, 0, 0);

    // =========================
    // BARCODE principal (BatchSage)
    // =========================
    const bc = barcodeDataUrl(batchSage);
    doc.setDrawColor(200);
    doc.rect(M + W(25), M + H(28), W(170), H(26));
    doc.addImage(bc, "PNG", M + W(28), M + H(31), W(164), H(20));

    // =========================
    // Batch Number Detail
    // =========================
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9 * S);
    doc.text("Batch Number Detail (SAGE)", M + W(25), M + H(62));

    doc.setFontSize(10 * S);
    doc.rect(M + W(25), M + H(64), W(170), H(10));

    // valeur en vert (dynamic)
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 140, 0);
    fitFontSize(doc, batchSage, W(165), 10 * S, 7.5 * S, "helvetica", "bold");
    doc.text(batchSage, M + W(28), M + H(71), { maxWidth: W(165) });
    doc.setTextColor(0, 0, 0);

    // =========================
    // RIGHT SIDE : description + supplier
    // =========================
    // Description (dyn) multi-lignes, ajuste la taille si trop grand
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22 * S);

    const descMaxW = W(80);
    const descLines = wrapText(doc, desc, descMaxW);

    // zone description: ~ 3 à 4 lignes max (pour rester propre)
    const maxDescLines = 4;
    const shown = descLines.slice(0, maxDescLines);

    // si beaucoup de lignes, on baisse la font
    if (descLines.length > 3) doc.setFontSize(18 * S);
    if (descLines.length > 4) doc.setFontSize(16 * S);

    const startY = M + H(50);
    const lineH = 7.5 * S;
    shown.forEach((ln, i) => doc.text(ln, M + W(205), startY + i * lineH));

    // code_reduit (placeholder)
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11 * S);
    doc.text("code_reduit", M + W(205), M + H(78));

    // supplier box dynamic
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11 * S);
    doc.rect(M + W(225), M + H(73), W(55), H(10));
    fitFontSize(doc, supplier, W(50), 11 * S, 7.5 * S, "helvetica", "bold");
    doc.text(supplier, M + W(228), M + H(80), { maxWidth: W(50) });

    // =========================
    // Projet (dynamic)
    // =========================
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16 * S);
    doc.text("Projet", M + W(205), M + H(102));

    doc.rect(M + W(235), M + H(94), W(45), H(14));
    fitFontSize(doc, project, W(41), 18 * S, 9 * S, "helvetica", "bold");
    doc.text(project, M + W(238), M + H(104), { maxWidth: W(41) });

    // =========================
    // Qty (dynamic)
    // =========================
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12 * S);
    doc.text("Qte", M + W(205), M + H(124));

    doc.setFont("helvetica", "bold");
    doc.rect(M + W(225), M + H(117), W(55), H(14));
    doc.setFontSize(16 * S);
    doc.text(fmtQty(data.qtyConsumed), M + W(228), M + H(127), { maxWidth: W(50) });

    // =========================
    // PN / BN / SN (dyn + fit)
    // =========================
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11 * S);

    doc.text("PN", M + W(25), M + H(90));
    doc.rect(M + W(40), M + H(84), W(80), H(10));
    fitFontSize(doc, pn, W(74), 11 * S, 7.5 * S, "helvetica", "bold");
    doc.text(pn, M + W(43), M + H(91), { maxWidth: W(74) });

    doc.text("BN", M + W(25), M + H(106));
    doc.rect(M + W(40), M + H(100), W(80), H(10));
    fitFontSize(doc, bn, W(74), 11 * S, 7.5 * S, "helvetica", "bold");
    doc.text(bn, M + W(43), M + H(107), { maxWidth: W(74) });

    doc.text("SN", M + W(25), M + H(119));
    doc.rect(M + W(40), M + H(113), W(80), H(10));
    fitFontSize(doc, sn, W(74), 11 * S, 7.5 * S, "helvetica", "bold");
    doc.text(sn, M + W(43), M + H(120), { maxWidth: W(74) });

    // =========================
    // LOGO généré selon type
    // =========================
    drawComponentLogo(doc, type, M + W(70), M + H(152));

    // =========================
    // QR code (trace) + dynamic payload
    // =========================
    const qrPayload =
        `BATCHSAGE=${batchSage}` +
        `|PN=${pn}` +
        `|BN=${bn}` +
        `|SN=${sn}` +
        `|PROJECT=${project}` +
        `|QTY=${data.qtyConsumed}` +
        `|TYPE=${type}` +
        `|PRINTED_BY=${printedBy}`;

    const qr = await QRCode.toDataURL(qrPayload, { margin: 1, width: 260 });
    doc.addImage(qr, "PNG", PAGE_W - M - W(40), PAGE_H - M - H(40), W(35), H(35));

    // =========================
    // Footer
    // =========================
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9 * S);
    doc.text(data.date.toLocaleString(), M, PAGE_H - M);
    doc.text("Page 1 sur 1", PAGE_W - M - W(25), PAGE_H - M);

    return doc.output("blob");
}
