package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.CreateProjectRequest;
import tn.sage.store.entities.Project;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.ProjectRepository;

import java.time.Year;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository repo;

    public Project getOrThrow(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ApiException("Projet introuvable (id = " + id + ")."));
    }

    public List<Project> list() {
        return repo.findAll();
    }

    @Transactional
    public Project create(CreateProjectRequest req) {
        if (req == null || req.name() == null || req.name().trim().isEmpty()) {
            throw new ApiException("Le nom du projet est obligatoire.");
        }

        String name = req.name().trim();

        if (repo.existsByNameIgnoreCase(name)) {
            throw new ApiException("Ce projet existe déjà : " + name);
        }

        String nextCode = generateNextCode();

        Project p = Project.builder()
                .code(nextCode)
                .name(name)
                .build();

        return repo.save(p);
    }

    private String generateNextCode() {
        String year = String.valueOf(Year.now().getValue());
        String prefix = "PRJ-" + year + "-";

        String lastCode = repo.findTopByCodeStartingWithOrderByCodeDesc(prefix)
                .map(Project::getCode)
                .orElse(null);

        int next = 1;

        if (lastCode != null && lastCode.startsWith(prefix)) {
            String tail = lastCode.substring(prefix.length()); // "001"
            try {
                next = Integer.parseInt(tail) + 1;
            } catch (NumberFormatException ignored) {
                next = 1;
            }
        }

        return prefix + String.format("%03d", next);
    }

    @Transactional
    public void delete(Long id) {
        // Optionnel: message plus clair si projet inexistant
        if (!repo.existsById(id)) {
            throw new ApiException("Impossible de supprimer : projet introuvable (id = " + id + ").");
        }
        repo.deleteById(id);
    }
}
