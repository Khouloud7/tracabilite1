import jsPDF from "jspdf";
import QRCode from "qrcode";
type RGB = readonly [number, number, number];
export type ComponentTypeMiniCardData = {

    partNumber: string;
    type?: string | null;          // CC/SC/FF
    supplier: string;
    project?: string | null;       // "CODE — Nom"
    family?: string | null;        // ✅ AJOUT
    description?: string | null;   // page 2
    imageUrl?: string | null;
};

type Options = {
    w?: number; // défaut 105
    h?: number; // défaut 65
    headerLine?: string;
    qrValue?: string | null;
    qrSizeMm?: number; // défaut 12
};

function safe(v: any) {
    return (v ?? "").toString().trim();
}

function clamp(n: number, min: number, max: number) {
    return Math.max(min, Math.min(max, n));
}

async function toDataUrlFromImageUrl(url: string): Promise<{ dataUrl: string; format: "PNG" | "JPEG" }> {
    const res = await fetch(url);
    const blob = await res.blob();
    const mime = (blob.type || "").toLowerCase();
    const format: "PNG" | "JPEG" = mime.includes("png") ? "PNG" : "JPEG";

    return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve({ dataUrl: String(r.result), format });
        r.onerror = reject;
        r.readAsDataURL(blob);
    });
}

function splitLines(doc: jsPDF, text: string, maxW: number) {
    const t = safe(text) || "—";
    return doc.splitTextToSize(t, maxW) as string[];
}

function fitTextSize(doc: jsPDF, text: string, maxW: number, startSize: number, minSize: number) {
    let size = startSize;
    doc.setFontSize(size);
    while (size > minSize && doc.getTextWidth(text) > maxW) {
        size -= 0.5;
        doc.setFontSize(size);
    }
    return size;
}

function drawPill(
    doc: jsPDF,
    x: number,
    y: number,
    text: string,
    bg: RGB,
    fg: RGB,
    fontSize = 9.2,
    padX = 3.5,
    h = 7,
    r = 3.5
) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontSize);
    const w = doc.getTextWidth(text) + padX * 2;

    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.roundedRect(x, y - h + 1.2, w, h, r, r, "F");

    doc.setTextColor(fg[0], fg[1], fg[2]);
    doc.text(text, x + padX, y);
    doc.setTextColor(0, 0, 0);

    return w;
}

/**
 * ✅ Boîte générique (utilisée pour Projet + Famille)
 */
function drawInfoBox(doc: jsPDF, args: {
    x: number; y: number; w: number; h: number;
    label: string;
    value: string;
    border: RGB;
    muted: RGB;
    navy: RGB;

}) {
    const pad = 3.2;

    doc.setDrawColor(args.border[0], args.border[1], args.border[2]);
    doc.setFillColor(250, 250, 250);
    doc.setLineWidth(0.25);
    doc.roundedRect(args.x, args.y, args.w, args.h, 4, 4, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(args.muted[0], args.muted[1], args.muted[2]);
    doc.text(args.label, args.x + pad, args.y + 6);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.2);
    doc.setTextColor(args.navy[0], args.navy[1], args.navy[2]);

    const textX = args.x + pad;
    const textY = args.y + 13;
    const textW = args.w - pad * 2;

    const lines = doc.splitTextToSize(safe(args.value) || "—", textW) as string[];
    const shown = lines.slice(0, 2);

    if (lines.length > 2) {
        let last = shown[1] || "";
        while (doc.getTextWidth(last + "…") > textW && last.length > 3) last = last.slice(0, -1);
        shown[1] = last + "…";
    }

    doc.text(shown, textX, textY);
    doc.setTextColor(0, 0, 0);
}

function addFullDescriptionPage(doc: jsPDF, data: ComponentTypeMiniCardData, opts: Options | undefined) {
    const desc = safe(data.description);
    if (!desc) return;

    const w = opts?.w ?? 105;
    const h = opts?.h ?? 80;

    const NAVY = [15, 23, 42] as const;
    const BG = [246, 247, 249] as const;
    const BORDER = [226, 232, 240] as const;
    const MUTED = [100, 116, 139] as const;

    doc.addPage([w, h], "landscape");

    doc.setFillColor(BG[0], BG[1], BG[2]);
    doc.rect(0, 0, w, h, "F");

    const m = 4;
    const x = m;
    const y = m;
    const cw = w - m * 2;
    const ch = h - m * 2;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cw, ch, 5, 5, "FD");

    const header = safe(opts?.headerLine) || "Sage Traçabilité • Store";
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(`${header} — Description`, x + 3.5, y + 7);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(safe(data.partNumber) || "—", x + 3.5, y + 15);

    const boxX = x + 3.5;
    const boxY = y + 18;
    const boxW = cw - 7;
    const boxH = ch - 22;

    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
    doc.setFillColor(250, 250, 250);
    doc.roundedRect(boxX, boxY, boxW, boxH, 4, 4, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text("Description (complète)", boxX + 3, boxY + 7);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.setLineHeightFactor(1.2);

    const textW = boxW - 6;
    const lines = doc.splitTextToSize(desc, textW) as string[];
    doc.text(lines, boxX + 3, boxY + 13);

    doc.setTextColor(0, 0, 0);
}

export async function generateComponentTypeMiniCardPdf(data: ComponentTypeMiniCardData, opts?: Options) {
    const w = opts?.w ?? 105;
    const h = opts?.h ?? 65;

    // Thème
    const NAVY = [15, 23, 42] as const;
    const OLIVE = [107, 122, 18] as const;
    const BG = [246, 247, 249] as const;
    const BORDER = [226, 232, 240] as const;
    const MUTED = [100, 116, 139] as const;

    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [w, h],
        compress: true,
    });

    // fond
    doc.setFillColor(BG[0], BG[1], BG[2]);
    doc.rect(0, 0, w, h, "F");

    // carte
    const m = 4;
    const x = m;
    const y = m;
    const cw = w - m * 2;
    const ch = h - m * 2;

    // ombre
    doc.setFillColor(235, 238, 242);
    doc.roundedRect(x + 0.6, y + 0.7, cw, ch, 5, 5, "F");

    // coquille
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cw, ch, 5, 5, "FD");

    // en-tête
    const header = safe(opts?.headerLine) || "Sage Traçabilité • Store";
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(header, x + 3.5, y + 6.2);

    // barre olive
    doc.setFillColor(OLIVE[0], OLIVE[1], OLIVE[2]);
    doc.roundedRect(x + 3.5, y + 7.6, 22, 1.6, 0.8, 0.8, "F");

    // pill "TYPE"
    const typeTxt = safe(data.type) || "—";
    drawPill(doc, x + cw - 33, y + 6.4, `TYPE • ${typeTxt}`, OLIVE, [255, 255, 255], 9.2, 3.6, 7, 3.5);

    // zone QR (droite)
    const hasQr = Boolean(opts?.qrValue);
    const qrSize = hasQr ? clamp(Number(opts?.qrSizeMm ?? 12), 9, 14) : 0;
    const qrPad = hasQr ? 2.5 : 0;
    const qrZoneW = hasQr ? (qrSize + qrPad * 2) : 0;

    // layout haut
    const topY = y + 12;

    // image
    const imgX = x + 3.5;
    const imgY = topY;
    const imgW = 18;
    const imgH = 18;

    // zone texte à droite de l'image
    const rightX = imgX + imgW + 4;
    const rightW = (x + cw - 3.5) - rightX - qrZoneW;

    // cadre image
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
    doc.setFillColor(250, 250, 250);
    doc.roundedRect(imgX, imgY, imgW, imgH, 3, 3, "FD");

    if (data.imageUrl) {
        try {
            const { dataUrl, format } = await toDataUrlFromImageUrl(data.imageUrl);
            doc.addImage(dataUrl, format, imgX + 1, imgY + 1, imgW - 2, imgH - 2);
        } catch {
            // ignore
        }
    } else {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
        doc.text("Pas d'image", imgX + 2.6, imgY + 10);
    }

    // Référence (Part Number)
    const pn = safe(data.partNumber) || "—";
    doc.setFont("helvetica", "bold");
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    const pnSize = fitTextSize(doc, pn, rightW, 17, 10);
    doc.setFontSize(pnSize);
    doc.text(pn, rightX, topY + 7);

    // Fournisseur
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.0);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text("Fournisseur", rightX, topY + 13);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.2);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(splitLines(doc, safe(data.supplier) || "—", rightW)[0], rightX, topY + 18);

    // zone bas : Projet + Famille + QR
    const bottomY = y + 34;
    const bottomH = (y + ch) - 3.5 - bottomY;

    const contentW = cw - 7 - qrZoneW;

    const projBoxX = x + 3.5;
    const projBoxY = bottomY;
    const projBoxW = Math.max(40, contentW * 0.62);
    const projBoxH = bottomH;

    const famBoxX = projBoxX + projBoxW + 3;
    const famBoxY = bottomY;
    const famBoxW = Math.max(25, contentW - projBoxW - 3);
    const famBoxH = bottomH;

    drawInfoBox(doc, {
        x: projBoxX,
        y: projBoxY,
        w: projBoxW,
        h: projBoxH,
        label: "Projet",
        value: safe(data.project) || "—",
        border: BORDER,
        muted: MUTED,
        navy: NAVY,
    });

    drawInfoBox(doc, {
        x: famBoxX,
        y: famBoxY,
        w: famBoxW,
        h: famBoxH,
        label: "Famille",
        value: safe(data.family) || "—",
        border: BORDER,
        muted: MUTED,
        navy: NAVY,
    });

    // QR
    if (hasQr && opts?.qrValue) {
        try {
            const qrDataUrl = await QRCode.toDataURL(opts.qrValue, {
                margin: 0,
                errorCorrectionLevel: "M",
                width: 300,
            });

            const qrX = x + cw - 3.5 - qrZoneW + qrPad;
            const qrY = y + ch - 3.5 - qrSize;

            doc.setFillColor(255, 255, 255);
            doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
            doc.roundedRect(qrX - 1.8, qrY - 1.8, qrSize + 3.6, qrSize + 3.6, 3, 3, "FD");

            doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
        } catch {
            // ignore
        }
    }

    // Page 2 : description complète (si elle existe)
    if (safe(data.description)) {
        addFullDescriptionPage(doc, data, opts);
    }

    doc.save(`type-composant_${pn || "carte"}.pdf`);
}
