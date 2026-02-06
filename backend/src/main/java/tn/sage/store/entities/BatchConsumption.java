package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "batch_consumptions",
        uniqueConstraints = @UniqueConstraint(name = "uk_stb_code", columnNames = "stb_code"))
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class BatchConsumption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name="stb_code", nullable = false, length = 32)
    private String stbCode; // STB2401-001

    @Column(name="day_code", nullable = false, length = 32)
    private String dayCode; // 2401

    @Column(name="seq", nullable = false)
    private int seq;

    @Column(name="component_type_part_number", nullable = false, length = 80)
    private String componentTypePartNumber; // partNumber du CT

    @Column(name="component_type_code", nullable = false, length = 20)
    private String componentTypeCode; // CC/SC/FF...

    @Column(name="project", length = 120)
    private String project;

    @Column(name="created_at", nullable = false)
    private Instant createdAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name="created_by_id", nullable = false)
    private User createdBy;

    @OneToMany(mappedBy = "batchConsumption", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<BatchConsumptionLine> lines = new ArrayList<>();
}
