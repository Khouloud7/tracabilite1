package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.sage.store.entities.Project;

import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    Optional<Project> findTopByCodeStartingWithOrderByCodeDesc(String prefix);
    boolean existsByNameIgnoreCase(String name);

}
