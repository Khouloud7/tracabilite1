package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.CreateComponentTypeRequest;
import tn.sage.store.dtos.requests.UpdateComponentTypeRequest;
import tn.sage.store.entities.ComponentType;
import tn.sage.store.entities.Family;
import tn.sage.store.entities.Project;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.mappers.ComponentTypeMapper;
import tn.sage.store.repositories.ComponentTypeRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ComponentTypeService {

    private final ComponentTypeRepository repo;
    private final ProjectService projectService; // ✅ AJOUT
    private final FamilyService familyService; // ✅ AJOUT

    public ComponentType create(CreateComponentTypeRequest req) {
        if (repo.existsById(req.partNumber().trim())) {
            throw new ApiException("Part number already exists: " + req.partNumber());
        }

        Project project = projectService.getOrThrow(req.projectId()); // ✅
        Family fam = familyService.getOrThrow(req.familyId());

        ComponentType entity = ComponentTypeMapper.toEntity(req, project,fam); // ✅
        return repo.save(entity);
    }

    public List<ComponentType> list() {
        return repo.findAll();
    }

    public ComponentType getOrThrow(String partNumber) {
        return repo.findById(partNumber)
                .orElseThrow(() -> new ApiException("Unknown part number: " + partNumber));
    }

    @Transactional
    public ComponentType update(String partNumber, UpdateComponentTypeRequest req) {
        ComponentType ct = getOrThrow(partNumber);

        if (req.supplier() != null) ct.setSupplier(req.supplier());
        if (req.description() != null) ct.setDescription(req.description());

        if (req.batchPrefix() != null) ct.setBatchPrefix(req.batchPrefix());
        if (req.batchDigits() != null) ct.setBatchDigits(req.batchDigits());

        if (req.serialPrefix() != null) ct.setSerialPrefix(req.serialPrefix());
        if (req.serialDigits() != null) ct.setSerialDigits(req.serialDigits());

        if (req.rotation() != null) ct.setRotation(req.rotation());
        if (req.plisMax() != null) ct.setPlisMax(req.plisMax());
        if (req.largeur() != null) ct.setLargeur(req.largeur());

        // ✅ project: Long -> Project
        if (req.projectId() != null) {
            Project project = projectService.getOrThrow(req.projectId());
            ct.setProject(project);
        }

        if (req.familyId() != null) {
            Family fam = familyService.getOrThrow(req.familyId());
            ct.setFamily(fam);
        }        if (req.type() != null) ct.setType(req.type());
        if (req.imageUrl() != null) ct.setImageUrl(req.imageUrl());

        return repo.save(ct);
    }

    @Transactional
    public void delete(String partNumber) {
        ComponentType ct = getOrThrow(partNumber);
        repo.delete(ct);
    }
}
