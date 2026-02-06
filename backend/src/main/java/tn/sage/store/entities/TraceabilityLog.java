package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;
import tn.sage.store.entities.enums.TraceEventType;

import java.time.Instant;

@Entity
@Table(name = "traceability_logs", indexes = @Index(name = "idx_trace_part", columnList = "part_number"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TraceabilityLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TraceEventType eventType;
    @Column(name = "part_number", nullable = false, columnDefinition = "text")
    private String partNumber;

    @Column(name = "batch_sage", columnDefinition = "text")
    private String batchSage;

    @Column(name = "serial_number", columnDefinition = "text")
    private String serialNumber;

    @Column(nullable = false)
    private double deltaQty;

    @Column(nullable = false)
    private double remainingQty;

    @Column(nullable = false)
    private Instant createdAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "actor_id", nullable = false)
    private User actor;

    @Column(name = "project", length = 120)
    private String project;

    @Column(length = 300)
    private String note;
}
