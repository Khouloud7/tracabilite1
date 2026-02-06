package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;
import tn.sage.store.entities.enums.IssueStatus;

import java.time.Instant;

@Entity
@Table(name = "consumption_issues",
        indexes = {
                @Index(name = "idx_issue_status", columnList = "status"),
                @Index(name = "idx_issue_created", columnList = "created_at")
        })
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class ConsumptionIssue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // L’item stock concerné
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "stock_item_id", nullable = false)
    private StockItem stockItem;

    // Qui a signalé l’erreur (consommateur)
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "reported_by_id", nullable = false)
    private User reportedBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private IssueStatus status;

    // La quantité saisie par erreur (ex: 50 au lieu de 5)
    @Column(name = "attempted_qty", nullable = false)
    private double attemptedQty;

    // La quantité restante au moment du signalement
    @Column(name = "remaining_at_report", nullable = false)
    private double remainingAtReport;

    // Message optionnel du consommateur
    @Column(length = 400)
    private String message;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    // --- Résolution admin ---
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolved_by_id")
    private User resolvedBy;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    // Nouvelle quantité restante décidée par admin
    @Column(name = "corrected_remaining_qty")
    private Double correctedRemainingQty;

    @Column(name = "correction_note", length = 400)
    private String correctionNote;
    @Column(name = "trace_log_id")
    private Long traceLogId;
    @Column(name = "qty_before_consume")
    private Double qtyBeforeConsume;

    @Column(name = "qty_after_consume")
    private Double qtyAfterConsume;

}
