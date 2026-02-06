package tn.sage.store.label;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RemainderLabelRepository extends JpaRepository<RemainderLabel, Long> {
    Optional<RemainderLabel> findByStockItemId(Long stockItemId);
    boolean existsByStockItemId(Long stockItemId);
    void deleteByStockItemId(Long stockItemId);
}
