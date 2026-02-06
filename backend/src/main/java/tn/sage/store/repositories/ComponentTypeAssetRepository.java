package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.sage.store.entities.ComponentTypeAsset;

import java.util.List;

public interface ComponentTypeAssetRepository extends JpaRepository<ComponentTypeAsset, Long> {
    List<ComponentTypeAsset> findByComponentType_PartNumberOrderByCreatedAtDesc(String partNumber);
}
