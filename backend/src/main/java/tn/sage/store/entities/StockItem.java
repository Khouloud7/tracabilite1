package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;
import tn.sage.store.entities.enums.StockStatus;

import java.time.Instant;

@Entity
@Table(name="stock_items",
        indexes = {
                @Index(name="idx_stock_part", columnList="part_number"),
                @Index(name="idx_stock_status", columnList="status")
        })
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StockItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;

    @Column(name="part_number", nullable = false, length = 80)
    private String partNumber; // copie pratique pour filtrer vite

    @Column(name="serial_number", length = 120)
    private String serialNumber; // nullable si mode BATCH

    @Column(name="received_qty", nullable = false)
    private double receivedQty;

    @Column(name="remaining_qty", nullable = false)
    private double remainingQty;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StockStatus status;

    @Column(nullable = false)
    private Instant createdAt;

    @Version
    private Long version;
    @Column(name = "has_remainder_pdf", nullable = false)
    private boolean hasRemainderPdf = false;
    // StockItem.java
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name="created_by_id")
    private User createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name="updated_by_id")
    private User updatedBy;

    @Column(name="updated_at")
    private Instant updatedAt;

}
