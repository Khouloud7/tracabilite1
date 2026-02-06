import jsPDF from "jspdf";
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";
import type { ConsumeBatchGroup } from "../api/consumeBatch.api";
import { getComponentType } from "../api/componentTypes.api";

function fmtQty(n: number) {
    return Number.isFinite(n) ? n.toFixed(2).replace(".", ",") : "";
}

/**
 * ✅ Barcode "douchette-friendly"
 */
function barcodeDataUrl(value: string) {
    const canvas = document.createElement("canvas");

    JsBarcode(canvas, value, {
        format: "CODE128",
        displayValue: false,
        width: 1.8,   // try 1.7–2.0
        height: 40,   // try 36–45
        margin: 0,
    });

    return canvas.toDataURL("image/png");
}

function wrapText(doc: jsPDF, text: string, maxWmm: number): string[] {
    const t = (text ?? "").toString().trim();
    if (!t) return [];
    return doc.splitTextToSize(t, maxWmm) as unknown as string[];
}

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

    if (t === "CC") {
        doc.triangle(x - 10, y - 6, x + 10, y - 6, x, y + 10, "F");
        doc.setFontSize(22);
        doc.text("CC", x + 20, y + 6);
        doc.setTextColor(0, 0, 0);
        return;
    }

    if (t === "SC") {
        const r = 10;
        const pts: Array<[number, number]> = [
            [-r, 0],
            [-r / 2, -r],
            [r / 2, -r],
            [r, 0],
            [r / 2, r],
            [-r / 2, r],
        ];

        const segs: Array<[number, number]> = [];
        for (let i = 0; i < pts.length; i++) {
            const [x1, y1] = pts[i];
            const [x2, y2] = pts[(i + 1) % pts.length];
            segs.push([x2 - x1, y2 - y1]);
        }

        doc.lines(segs as any, x + pts[0][0], y + pts[0][1], [1, 1], "F", true);

        doc.setFontSize(22);
        doc.text("SC", x + 20, y + 6);
        doc.setTextColor(0, 0, 0);
        return;
    }

    if (t === "FF") {
        doc.rect(x - 10, y - 8, 20, 16, "F");
        doc.setFontSize(22);
        doc.text("FF", x + 20, y + 6);
        doc.setTextColor(0, 0, 0);
        return;
    }

    doc.setFontSize(18);
    doc.text(t || "?", x, y);
    doc.setTextColor(0, 0, 0);
}

export async function generateConsumptionBatchRecapPdf(input: {
    date: Date;
    batches: ConsumeBatchGroup[];
}) {
    // ✅ A4 landscape (comme tu veux)
    const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });

    // ✅ dimensions réelles du PDF (pas en dur)
    const PAGE_W = doc.internal.pageSize.getWidth();   // 297mm
    const PAGE_H = doc.internal.pageSize.getHeight();  // 210mm

    const S = 0.92;
    const W = (v: number) => v * S;
    const H = (v: number) => v * S;

    const M = 12;

    for (let pageIndex = 0; pageIndex < input.batches.length; pageIndex++) {
        const b = input.batches[pageIndex];
        if (pageIndex > 0) doc.addPage();

        const stb = (b.stbCode ?? "").trim() || "STB??????-???";
        const type = (b.componentTypeCode ?? "").toString();
        const project = (b.project ?? "—").toString().trim() || "—";
        const printedBy = (b.printedBy ?? "—").toString();

        // ✅ PN + Description depuis ComponentType
        let partNumber = "";
        let ctDesc = "";
        try {
            const pn =
                (b as any).componentTypePartNumber ||
                (b.lines && b.lines.length > 0 ? (b.lines[0] as any).partNumber : null);

            if (pn) {
                const ct = await getComponentType(String(pn));
                partNumber = (ct.partNumber ?? "").toString().trim();
                ctDesc = (ct.description ?? "").toString().trim();
            }
        } catch {
            partNumber = "";
            ctDesc = "";
        }
        if (!partNumber) partNumber = "—";
        if (!ctDesc) ctDesc = "—";

        const totalQty = (b.lines ?? []).reduce((acc, x) => acc + (Number(x.qtyConsumed) || 0), 0);

        // =========================
        // HEADER (FR)
        // =========================
        doc.setFillColor(26, 55, 153);
        doc.rect(M, M, PAGE_W - 2 * M, H(18), "F");

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16 * S);
        doc.text("Récapitulatif de consommation (Batch)", M + W(6), M + H(12));

        doc.setFontSize(9.5 * S);
        doc.text(input.date.toLocaleString("fr-FR"), PAGE_W - M - W(72), M + H(7));

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10 * S);
        fitFontSize(doc, `Imprimé par : ${printedBy}`, W(120), 10 * S, 7.5 * S, "helvetica", "bold");
        doc.text(`Imprimé par : ${printedBy}`, PAGE_W - M - W(120), M + H(14), { maxWidth: W(120) });

        doc.setTextColor(0, 0, 0);

        // =========================
        // BARCODE principal (STB) ✅ douchette-friendly
        // =========================
        const bc = barcodeDataUrl(stb);

        const boxX = M + W(25);
        const boxY = M + H(28);
        const boxW = W(170);
        const boxH = H(26);

        doc.setDrawColor(200);
        doc.rect(boxX, boxY, boxW, boxH);

        // ✅ Taille scan OK sur A4
        const imgW = W(125);
        const imgH = H(16);

        const imgX = boxX + (boxW - imgW) / 2;
        const imgY = boxY + (boxH - imgH) / 2;

        doc.addImage(bc, "PNG", imgX, imgY, imgW, imgH);

        // =========================
        // Détail Batch (STB)
        // =========================
        doc.setDrawColor(0);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9 * S);
        doc.text("Détail Batch (STB)", M + W(25), M + H(62));

        doc.setFontSize(10 * S);
        doc.rect(M + W(25), M + H(64), W(170), H(10));

        doc.setFont("helvetica", "bold");
        doc.setTextColor(0, 140, 0);
        fitFontSize(doc, stb, W(165), 10 * S, 7.5 * S, "helvetica", "bold");
        doc.text(stb, M + W(28), M + H(71), { maxWidth: W(165) });
        doc.setTextColor(0, 0, 0);

        // =========================
        // DESCRIPTION (gauche)
        // =========================
        const descBoxX = M + W(25);
        const descBoxY = M + H(78);
        const descBoxW = W(170);
        const descBoxH = H(70);

        doc.setDrawColor(0);
        doc.setLineWidth(0.6);
        doc.rect(descBoxX, descBoxY, descBoxW, descBoxH);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12 * S);
        doc.text("Description", descBoxX + W(4), descBoxY + H(8));

        doc.setFont("helvetica", "normal");
        doc.setFontSize(11 * S);

        const textMaxW = descBoxW - W(8);
        const lines = wrapText(doc, ctDesc, textMaxW);
        const startTextY = descBoxY + H(16);
        const lineH = 6.2 * S;

        const maxLines = Math.floor((descBoxH - H(20)) / lineH);
        lines.slice(0, Math.max(1, maxLines)).forEach((ln, i) => {
            doc.text(ln, descBoxX + W(4), startTextY + i * lineH);
        });

        // =========================
        // RIGHT SIDE : PN + Projet + Qté
        // =========================
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16 * S);
        doc.text("Référence (PN)", M + W(205), M + H(52));

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14 * S);
        fitFontSize(doc, partNumber, W(85), 14 * S, 9 * S, "helvetica", "bold");
        doc.text(partNumber, M + W(205), M + H(62), { maxWidth: W(85) });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14 * S);
        doc.text("Projet", M + W(205), M + H(98));

        doc.setDrawColor(200);
        doc.rect(M + W(235), M + H(90), W(55), H(14));
        doc.setDrawColor(0);

        fitFontSize(doc, project, W(51), 12 * S, 8.5 * S, "helvetica", "bold");
        doc.text(project, M + W(238), M + H(99), { maxWidth: W(51) });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12 * S);
        doc.text("Qté (Total)", M + W(205), M + H(120));

        doc.setDrawColor(200);
        doc.rect(M + W(235), M + H(113), W(55), H(14));
        doc.setDrawColor(0);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(16 * S);
        doc.text(fmtQty(totalQty), M + W(238), M + H(123), { maxWidth: W(51) });

        // =========================
        // QR code : en bas à droite
        // =========================
        const qrPayload =
            `STB=${stb}` +
            `|TYPE=${type}` +
            `|PN=${partNumber}` +
            `|PROJET=${project}` +
            `|QTE_TOTAL=${fmtQty(totalQty)}` +
            `|IMPRIME_PAR=${printedBy}`;

        const qr = await QRCode.toDataURL(qrPayload, { margin: 1, width: 260 });
        doc.addImage(qr, "PNG", PAGE_W - M - W(40), PAGE_H - M - H(40), W(35), H(35));

        // =========================
        // LOGO DU TYPE
        // =========================
        drawComponentLogo(doc, type, M + W(75), PAGE_H - M - H(28));

        // =========================
        // Footer (FR)
        // =========================
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9 * S);
        doc.text(input.date.toLocaleString("fr-FR"), M, PAGE_H - M);
        doc.text(`Page ${pageIndex + 1} sur ${input.batches.length}`, PAGE_W - M - W(45), PAGE_H - M);
    }

    return doc.output("blob");
}
