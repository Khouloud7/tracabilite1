package tn.sage.store.repositories;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.sage.store.entities.TraceabilityLog;
import tn.sage.store.entities.enums.TraceEventType;

import java.util.List;
import java.util.Optional;

@Repository
public interface TraceabilityLogRepository
        extends JpaRepository<TraceabilityLog, Long>,
        JpaSpecificationExecutor<TraceabilityLog> {

    @EntityGraph(attributePaths = {"actor"})
    List<TraceabilityLog> findTop200ByOrderByCreatedAtDesc();

    @Query("""
select tl from TraceabilityLog tl
where (:partNumber is null or lower(tl.partNumber) like lower(concat('%', :partNumber, '%')))
  and (:batchNumber is null or lower(tl.batchSage)  like lower(concat('%', :batchNumber, '%')))
  and (:serialNumber is null or lower(tl.serialNumber) like lower(concat('%', :serialNumber, '%')))
order by tl.createdAt desc
""")
    List<TraceabilityLog> search(
            @Param("partNumber") String partNumber,
            @Param("batchNumber") String batchNumber,
            @Param("serialNumber") String serialNumber,
            Pageable pageable
    );
    @Query(value = """
    select l.*
    from traceability_logs l
    join users a on a.id = l.actor_id
    where (:pn is null or l.part_number ilike concat('%', cast(:pn as text), '%'))
      and (:bn is null or l.batch_sage  ilike concat('%', cast(:bn as text), '%'))
      and (:sn is null or l.serial_number ilike concat('%', cast(:sn as text), '%'))
    order by l.created_at desc
    limit 200
""", nativeQuery = true)
    List<TraceabilityLog> searchNative(
            @Param("pn") String partNumber,
            @Param("bn") String batchNumber,
            @Param("sn") String serialNumber
    );
    @Query("""
        select t from TraceabilityLog t
        where t.partNumber = :pn
          and t.batchSage = :bn
          and t.serialNumber = :sn
        order by t.createdAt desc
        """)
    Optional<TraceabilityLog> findLatestByKey(
            @Param("pn") String pn,
            @Param("bn") String bn,
            @Param("sn") String sn
    );
    Optional<TraceabilityLog>
    findFirstByPartNumberAndBatchSageAndSerialNumberAndEventTypeOrderByCreatedAtDesc(
            String partNumber,
            String batchSage,
            String serialNumber,
            TraceEventType eventType
    );


    List<TraceabilityLog> findByActor_MatriculeAndEventTypeOrderByCreatedAtDesc(
            String actorMatricule,
            TraceEventType eventType,
            Pageable pageable
    );
    Optional<TraceabilityLog> findTopByPartNumberAndBatchSageAndSerialNumberOrderByCreatedAtDesc(
            String partNumber,
            String batchSage,
            String serialNumber
    );

}
