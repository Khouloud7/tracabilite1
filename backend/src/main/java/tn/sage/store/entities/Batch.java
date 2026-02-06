package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "batches",
        uniqueConstraints = @UniqueConstraint(name = "uk_batch_sage", columnNames = {"batch_sage"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Batch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "part_number", nullable = false)
    private ComponentType componentType;

    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<StockItem> stockItems = new ArrayList<>();

    @Column(name = "batch_supplier", length = 120)
    private String batchSupplier;

    @Column(name = "batch_sage", nullable = false, length = 120)
    private String batchSage;

    @Column(nullable = false)
    private Instant createdAt;
}
