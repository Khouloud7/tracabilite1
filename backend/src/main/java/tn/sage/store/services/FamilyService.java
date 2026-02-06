// tn/sage/store/services/FamilyService.java
package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.CreateFamilyRequest;
import tn.sage.store.dtos.requests.UpdateFamilyRequest;
import tn.sage.store.entities.Family;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.FamilyRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FamilyService {

    private final FamilyRepository repo;

    public Family create(CreateFamilyRequest req) {
        String name = req.name().trim();

        if (repo.existsByNameIgnoreCase(name)) {
            throw new ApiException("La famille existe déjà : " + name);
        }

        return repo.save(Family.builder().name(name).build());
    }

    public List<Family> list() {
        return repo.findAll();
    }

    public Family getOrThrow(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ApiException("Famille introuvable (id = " + id + ")"));
    }

    @Transactional
    public Family update(Long id, UpdateFamilyRequest req) {
        Family f = getOrThrow(id);

        if (req.name() != null) {
            String name = req.name().trim();

            // ✅ si on change le nom, vérifier l'unicité
            if (!name.equalsIgnoreCase(f.getName()) && repo.existsByNameIgnoreCase(name)) {
                throw new ApiException("La famille existe déjà : " + name);
            }

            f.setName(name);
        }

        return repo.save(f);
    }

    @Transactional
    public void delete(Long id) {
        // Si utilisée par des Component Types, tu peux avoir une erreur FK
        repo.delete(getOrThrow(id));
    }
}
