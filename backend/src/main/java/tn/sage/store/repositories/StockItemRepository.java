package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.sage.store.entities.StockItem;
import tn.sage.store.entities.enums.StockStatus;

import java.util.List;
import java.util.Optional;

public interface StockItemRepository extends JpaRepository<StockItem, Long> {

    List<StockItem> findByPartNumberAndStatus(String partNumber, StockStatus status);

    boolean existsByPartNumberAndSerialNumber(String partNumber, String serialNumber);

    Optional<StockItem> findByPartNumberAndSerialNumberAndBatch_BatchSageAndStatus(
            String partNumber,
            String serialNumber,
            String batchSage,
            StockStatus status
    );
    Optional<StockItem> findByPartNumberAndBatch_BatchSageAndSerialNumber(
            String partNumber,
            String batchSage,
            String serialNumber
    );
}
