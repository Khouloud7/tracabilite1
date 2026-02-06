package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "batch_consumption_lines")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class BatchConsumptionLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name="batch_consumption_id", nullable = false)
    private BatchConsumption batchConsumption;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name="stock_item_id", nullable = false)
    private StockItem stockItem;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name="trace_log_id", nullable = false)
    private TraceabilityLog traceLog;

    @Column(name="part_number", nullable = false, length = 80)
    private String partNumber;

    @Column(name="batch_sage", columnDefinition = "text")
    private String batchSage;

    @Column(name="serial_number", columnDefinition = "text")
    private String serialNumber;

    @Column(name="qty_consumed", nullable = false)
    private double qtyConsumed;

    @Column(name="remaining_after", nullable = false)
    private double remainingAfter;
}
