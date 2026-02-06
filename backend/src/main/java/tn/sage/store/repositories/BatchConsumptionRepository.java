package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.sage.store.entities.BatchConsumption;

import java.util.Optional;

@Repository
public interface BatchConsumptionRepository extends JpaRepository<BatchConsumption, Long> {
    Optional<BatchConsumption> findByStbCode(String stbCode);
    @Query("""
        select bc from BatchConsumption bc
        left join fetch bc.createdBy
        left join fetch bc.lines l
        left join fetch l.traceLog
        left join fetch l.stockItem
        where bc.stbCode = :stb
    """)
    Optional<BatchConsumption> findOneWithLinesByStb(@Param("stb") String stbCode);
}
