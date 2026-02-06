package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.sage.store.entities.ConsumptionIssue;
import tn.sage.store.entities.enums.IssueStatus;

import java.util.List;
import java.util.Optional;

public interface ConsumptionIssueRepository extends JpaRepository<ConsumptionIssue, Long> {

    List<ConsumptionIssue> findByStatusOrderByCreatedAtDesc(IssueStatus status);

    List<ConsumptionIssue> findByReportedBy_MatriculeOrderByCreatedAtDesc(String matricule);
    boolean existsByReportedBy_MatriculeAndStockItem_PartNumberAndStockItem_Batch_BatchSageAndStockItem_SerialNumber(
            String matricule,
            String partNumber,
            String batchSage,
            String serialNumber
    );

    Optional<ConsumptionIssue> findTopByReportedBy_MatriculeAndStockItem_PartNumberAndStockItem_Batch_BatchSageAndStockItem_SerialNumberOrderByCreatedAtDesc(
            String matricule,
            String partNumber,
            String batchSage,
            String serialNumber
    );

}
