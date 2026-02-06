package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;
import tn.sage.store.entities.enums.ComponentClass;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "component_types")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComponentType {

    @Id
    @Column(name = "part_number", nullable = false, length = 80)
    private String partNumber;

    @Column(nullable = false, length = 120)
    private String supplier;

    @Column(length = 1500)
    private String description;

    // ✅ règles OPTIONNELLES (nullable)
    @Column(name = "batch_prefix", length = 30)
    private String batchPrefix;

    @Column(name = "batch_digits")
    private Integer batchDigits;

    @Column(name = "serial_prefix", length = 30)
    private String serialPrefix;

    @Column(name = "serial_digits")
    private Integer serialDigits;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id")
    private Family family;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private ComponentClass type; // CC / SC / FF

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @OneToMany(mappedBy = "componentType", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Batch> batches = new ArrayList<>();
    @OneToMany(mappedBy = "componentType", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ComponentTypeAsset> assets = new ArrayList<>();

    // autres champs (optionnels)
    private Integer rotation;
    private Integer plisMax;
    private Double largeur;

    @PrePersist
    @PreUpdate
    private void normalize() {
        if (partNumber != null) partNumber = partNumber.trim();
        if (supplier != null) supplier = supplier.trim();
        if (description != null) description = description.trim();

        if (batchPrefix != null) batchPrefix = batchPrefix.trim();
        if (serialPrefix != null) serialPrefix = serialPrefix.trim();

        if (imageUrl != null) imageUrl = imageUrl.trim();

        // ✅ si <= 0 => null (pas de règle)
        if (batchDigits != null && batchDigits <= 0) batchDigits = null;
        if (serialDigits != null && serialDigits <= 0) serialDigits = null;

        // ✅ si prefix vide => null
        if (batchPrefix != null && batchPrefix.isBlank()) batchPrefix = null;
        if (serialPrefix != null && serialPrefix.isBlank()) serialPrefix = null;
    }
}
