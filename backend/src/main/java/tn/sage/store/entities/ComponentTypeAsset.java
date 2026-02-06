package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "component_type_assets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComponentTypeAsset {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "component_type_part_number", nullable = false)
    private ComponentType componentType;

    @Column(name = "original_name", nullable = false, length = 300)
    private String originalName;

    @Column(name = "content_type", length = 120)
    private String contentType;

    @Column(name = "size_bytes")
    private Long sizeBytes;

    @Column(name = "ext", length = 20)
    private String ext;

    @Column(name = "url", nullable = false, length = 800)
    private String url;

    @Column(name = "public_id", nullable = false, length = 500)
    private String publicId;

    // ✅ NEW: indispensable pour delete correct chez Cloudinary
    @Column(name = "resource_type", nullable = false, length = 20)
    private String resourceType;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @PrePersist
    void prePersist() {
        createdAt = Instant.now();
        if (resourceType == null || resourceType.isBlank()) {
            resourceType = "raw";
        }
    }
}
