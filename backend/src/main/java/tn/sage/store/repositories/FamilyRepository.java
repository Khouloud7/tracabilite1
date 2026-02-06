// tn/sage/store/repositories/FamilyRepository.java
package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.sage.store.entities.Family;

import java.util.Optional;

public interface FamilyRepository extends JpaRepository<Family, Long> {
    boolean existsByNameIgnoreCase(String name);
    Optional<Family> findByNameIgnoreCase(String name);
}
