package tn.sage.store.label;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import tn.sage.store.entities.Batch;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

public class RemainderPdfGenerator {

    private static final DateTimeFormatter DF =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss").withZone(ZoneId.systemDefault());

    public static byte[] generate(RemainderPdfPayload p) throws IOException {
        try (PDDocument doc = new PDDocument()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                float x = 60;
                float y = 760;

                // Title
                cs.beginText();
                cs.setFont(PDType1Font.HELVETICA_BOLD, 18);
                cs.newLineAtOffset(x, y);
                cs.showText("Identification - Rouleau Entame");
                cs.endText();

                y -= 40;

                y = line(cs, x, y, "Date", DF.format(p.date()));
                y = line(cs, x, y, "Projet", safe(p.project()));
                y = line(cs, x, y, "PN (Part Number)", p.partNumber());
                y = line(cs, x, y, "Fournisseur", safe(p.supplier()));
                y = line(cs, x, y, "Description", safe(p.description()));
                y = line(cs, x, y, "Rotation", num(p.rotation()));
                y = line(cs, x, y, "Plis max", num(p.plisMax()));
                y = line(cs, x, y, "Largeur", num(p.largeur()));
                y = line(cs, x, y, "Batch", batchToString(p.batch()));
                y = line(cs, x, y, "Lot / Serie", p.serialOrLot());
                y = line(cs, x, y, "Reste", String.valueOf(p.remainingQty()));

                // QR code on right
                String qrText = "PN=" + p.partNumber()
                        + "|BATCH=" + p.batch()
                        + "|LOT=" + p.serialOrLot()
                        + "|REST=" + p.remainingQty();

                PDImageXObject qrImg = qrToImage(doc, qrText, 170);
                cs.drawImage(qrImg, 360, 520, 170, 170);
            }

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            doc.save(out);
            return out.toByteArray();
        }
    }
    private static String batchToString(Object b) {
        if (b == null) return "-";
        try {
            var m = b.getClass().getMethod("getCode");
            Object v = m.invoke(b);
            return v == null ? "-" : v.toString();
        } catch (Exception ignored) {}
        return b.toString();
    }

    private static float line(PDPageContentStream cs, float x, float y, String k, String v) throws IOException {
        cs.beginText();
        cs.setFont(PDType1Font.HELVETICA_BOLD, 11);
        cs.newLineAtOffset(x, y);
        cs.showText(k + " : ");
        cs.endText();

        cs.beginText();
        cs.setFont(PDType1Font.HELVETICA, 11);
        cs.newLineAtOffset(x + 160, y);
        cs.showText(v);
        cs.endText();

        return y - 18;
    }

    private static PDImageXObject qrToImage(PDDocument doc, String text, int size) throws IOException {
        try {
            QRCodeWriter w = new QRCodeWriter();
            BitMatrix bm = w.encode(text, BarcodeFormat.QR_CODE, size, size);
            var img = MatrixToImageWriter.toBufferedImage(bm);
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            javax.imageio.ImageIO.write(img, "png", baos);
            return PDImageXObject.createFromByteArray(doc, baos.toByteArray(), "qr.png");
        } catch (WriterException e) {
            throw new IOException(e);
        }
    }

    private static String safe(String v) { return v == null ? "-" : v; }
    private static String num(Number n) { return n == null ? "-" : String.valueOf(n); }

    public record RemainderPdfPayload(
            Instant date,
            String project,
            String partNumber,
            String supplier,
            String description,
            Integer rotation,
            Integer plisMax,
            Double largeur,
            Batch batch,
            String serialOrLot,
            double remainingQty
    ) {}
}
