package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.sage.store.entities.Batch;

import java.util.Optional;

public interface BatchRepository extends JpaRepository<Batch, Long> {
    Optional<Batch> findByComponentType_PartNumberAndBatchSage(String partNumber, String batchSage);
}
