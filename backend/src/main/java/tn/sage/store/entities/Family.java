// tn/sage/store/entities/Family.java
package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "families")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Family {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String name;

    @PrePersist
    @PreUpdate
    private void normalize() {
        if (name != null) name = name.trim();
    }
}
