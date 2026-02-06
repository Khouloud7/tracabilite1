package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.sage.store.entities.BatchConsumptionLine;

@Repository
public interface BatchConsumptionLineRepository extends JpaRepository<BatchConsumptionLine, Long> {
}
