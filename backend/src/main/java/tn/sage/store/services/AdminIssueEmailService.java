package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import tn.sage.store.entities.ConsumptionIssue;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminIssueEmailService {

    private final JavaMailSender mailSender;

    @Value("${app.alert.admin.email}")
    private String adminEmail;

    @Value("${app.alert.mail.enabled:true}")
    private boolean enabled;

    public void sendNewIssueEmail(ConsumptionIssue issue) {
        if (!enabled) return;

        try {
            var it = issue.getStockItem();
            var rep = issue.getReportedBy();

            String subject = "[Sage Store] Nouvelle réclamation — "
                    + it.getPartNumber() + " / " + it.getBatch().getBatchSage() + " / " + it.getSerialNumber();

            // Format date plus lisible (si createdAt est LocalDateTime)
            String createdAt = safeDate(issue.getCreatedAt());

            // Content-ID unique pour l’image inline
            String logoCid = "sage-logo-" + UUID.randomUUID();

            String messageBlock = (issue.getMessage() != null && !issue.getMessage().trim().isEmpty())
                    ? """
                      <div style="margin-top:14px">
                        <div style="font-weight:700;margin-bottom:6px;color:#0f172a">Message</div>
                        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;color:#0f172a">
                          %s
                        </div>
                      </div>
                      """.formatted(escape(issue.getMessage()))
                    : "";
            String html = """
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
</head>

<body style="margin:0;padding:0;background:#f1f5f9">
  <div style="max-width:740px;margin:0 auto;padding:28px 16px;font-family:Arial,sans-serif;color:#0f172a">

    <!-- OUTER CARD -->
    <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden;box-shadow:0 10px 28px rgba(15,23,42,.07)">

      <!-- HEADER (table = meilleur support email) -->
      <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">
        <tr>
          <td style="padding:18px 18px 14px;border-bottom:1px solid #e2e8f0">
            <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">
              <tr>
                <!-- Logo -->
                <td style="width:56px;vertical-align:middle">
                  <div style="width:48px;height:48px;border-radius:14px;background:#0f172a;overflow:hidden;display:inline-block">
                    <img src="cid:%s" alt="Sage" style="width:48px;height:48px;display:block;object-fit:cover">
                  </div>
                </td>

                <!-- Title -->
                <td style="padding-left:12px;vertical-align:middle">
                  <div style="font-size:14px;color:#64748b;margin-bottom:2px">
                    Sage Store • Traçabilité
                  </div>
                  <div style="font-size:26px;font-weight:900;letter-spacing:.2px;line-height:1.15;margin-top:2px">
                    Nouvelle réclamation de consommation
                  </div>
                </td>

                <!-- Date -->
                <td style="width:220px;vertical-align:middle;text-align:right">
                  <div style="font-size:12px;color:#64748b;margin-bottom:4px;font-weight:700">Date</div>
                  <div style="font-size:13px;color:#0f172a;line-height:1.2">%s</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <!-- BODY -->
      <div style="padding:20px 18px 22px">

        <!-- Badge -->
        <div style="display:inline-block;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;
                    padding:9px 12px;border-radius:999px;font-size:12px;font-weight:800;margin-bottom:18px">
          ⚠️ Action requise — Réclamation signalée
        </div>

        <!-- SECTION: Opérateur -->
        <div style="margin-top:6px;margin-bottom:18px">
          <div style="font-size:14px;font-weight:900;margin-bottom:10px;color:#0f172a">
            Opérateur
          </div>
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:14px 14px">
            <div style="font-size:13px;color:#334155;line-height:1.7">
              <div style="margin-bottom:6px"><span style="color:#64748b">Nom :</span> <b>%s</b></div>
              <div><span style="color:#64748b">Matricule :</span> <b>%s</b></div>
            </div>
          </div>
        </div>

        <!-- SECTION: Article -->
        <div style="margin-top:0;margin-bottom:18px">
          <div style="font-size:14px;font-weight:900;margin-bottom:10px;color:#0f172a">
            Article
          </div>
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:14px 14px">
            <div style="font-size:13px;color:#334155;line-height:1.7">
              <div style="margin-bottom:6px"><span style="color:#64748b">PN :</span> <b>%s</b></div>
              <div style="margin-bottom:6px"><span style="color:#64748b">BN :</span> <b>%s</b></div>
              <div style="margin-bottom:6px"><span style="color:#64748b">SN :</span> <b>%s</b></div>
              <div><span style="color:#64748b">StockItemId :</span> <b>#%s</b></div>
            </div>
          </div>
        </div>

        <!-- SECTION: Données -->
        <div style="margin-top:0;margin-bottom:18px">
          <div style="font-size:14px;font-weight:900;margin-bottom:10px;color:#0f172a">
            Données
          </div>

          <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:0 10px">
            <tr>
              <td style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:14px">
                <div style="font-size:12px;color:#64748b;margin-bottom:6px">Quantité saisie (erronée)</div>
                <div style="font-size:18px;font-weight:900;color:#0f172a">%s</div>
              </td>
            </tr>

            <tr>
              <td style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:14px">
                <div style="font-size:12px;color:#64748b;margin-bottom:6px">Reste au moment du signalement</div>
                <div style="font-size:18px;font-weight:900;color:#0f172a">%s</div>
              </td>
            </tr>

            <tr>
              <td style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:14px">
                <div style="font-size:12px;color:#64748b;margin-bottom:6px">Reste actuel</div>
                <div style="font-size:18px;font-weight:900;color:#0f172a">%s</div>
              </td>
            </tr>
          </table>

          %s
        </div>

        <!-- FOOTER -->
        <div style="margin-top:22px;padding-top:14px;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.6">
          Ceci est un email automatique (notifications Sage Traçabilité).<br>
          Merci de traiter la réclamation depuis l’espace Admin.
        </div>

      </div>
    </div>

    <div style="text-align:center;color:#94a3b8;font-size:11px;margin-top:12px">
      © Sage Store
    </div>

  </div>
</body>
</html>
""".formatted(
                    logoCid,
                    createdAt,
                    escape(rep.getFullName()),
                    escape(rep.getMatricule()),
                    escape(it.getPartNumber()),
                    escape(it.getBatch().getBatchSage()),
                    escape(it.getSerialNumber()),
                    String.valueOf(it.getId()),
                    String.valueOf(issue.getAttemptedQty()),
                    String.valueOf(issue.getRemainingAtReport()),
                    String.valueOf(it.getRemainingQty()),
                    messageBlock
            );


            var mime = mailSender.createMimeMessage();
            var helper = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
            helper.setTo(adminEmail);
            helper.setSubject(subject);
            helper.setText(html, true);

            // ✅ Logo inline depuis src/main/resources/logo.webp
            var logo = new ClassPathResource("logo.webp");
            helper.addInline(logoCid, logo, "image/webp");

            mailSender.send(mime);

        } catch (Exception e) {
            System.err.println("[MAIL] Failed to send issue email: " + e.getMessage());
        }
    }

    private String escape(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    private String safeDate(Object createdAt) {
        // Si tu utilises LocalDateTime / OffsetDateTime etc, adapte si besoin.
        // Là, on fait simple et robuste.
        if (createdAt == null) return "-";
        return createdAt.toString();
    }
}
