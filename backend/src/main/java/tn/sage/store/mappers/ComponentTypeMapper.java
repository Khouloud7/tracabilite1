package tn.sage.store.mappers;

import tn.sage.store.dtos.requests.CreateComponentTypeRequest;
import tn.sage.store.dtos.responses.ComponentTypeResponse;
import tn.sage.store.entities.ComponentType;
import tn.sage.store.entities.Family;
import tn.sage.store.entities.Project;

public class ComponentTypeMapper {

    public static ComponentType toEntity(CreateComponentTypeRequest req, Project project, Family fam) {
        return ComponentType.builder()
                .partNumber(req.partNumber())
                .supplier(req.supplier())
                .description(req.description())

                .batchPrefix(req.batchPrefix())
                .batchDigits(req.batchDigits())
                .serialPrefix(req.serialPrefix())
                .serialDigits(req.serialDigits())

                .rotation(req.rotation())
                .plisMax(req.plisMax())
                .largeur(req.largeur())

                .project(project) // ✅ CHANGÉ
                .family(fam)
                .type(req.type())
                .imageUrl(req.imageUrl())
                .build();
    }

    public static ComponentTypeResponse toResponse(ComponentType entity) {
        var p = entity.getProject();
        var f = entity.getFamily(); // ✅ Family entity (nullable)

        return new ComponentTypeResponse(
                entity.getPartNumber(),
                entity.getSupplier(),
                entity.getDescription(),

                entity.getBatchPrefix(),
                entity.getBatchDigits(),
                entity.getSerialPrefix(),
                entity.getSerialDigits(),

                entity.getRotation(),
                entity.getPlisMax(),
                entity.getLargeur(),

                p != null ? p.getId() : null,
                p != null ? p.getCode() : null,
                p != null ? p.getName() : null,
                f != null ? f.getId() : null,     // ✅ familyId
                f != null ? f.getName() : null,   // ✅ familyName
                entity.getType(),
                entity.getImageUrl()
        );
    }
}
