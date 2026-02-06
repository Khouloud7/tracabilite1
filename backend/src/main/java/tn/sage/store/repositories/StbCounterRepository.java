package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.sage.store.entities.StbCounter;

import jakarta.persistence.LockModeType;
import java.util.Optional;

@Repository
public interface StbCounterRepository extends JpaRepository<StbCounter, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from StbCounter c where c.dayCode = :dayCode")
    Optional<StbCounter> findForUpdate(@Param("dayCode") String dayCode);
}
