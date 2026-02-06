package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "projects",
        uniqueConstraints = @UniqueConstraint(name = "uk_projects_code", columnNames = "code"))
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor @Builder
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String code;   // ex: PRJ-2026-001

    @Column(nullable = false, length = 160)
    private String name;   // ex: Projet BMW

    @PrePersist
    @PreUpdate
    private void normalize() {
        if (code != null) code = code.trim();
        if (name != null) name = name.trim();
        if (code != null && code.isBlank()) code = null;
        if (name != null && name.isBlank()) name = null;
    }
}
