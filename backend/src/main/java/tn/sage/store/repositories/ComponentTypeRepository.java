package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.sage.store.entities.ComponentType;

public interface ComponentTypeRepository extends JpaRepository<ComponentType, String> {}
