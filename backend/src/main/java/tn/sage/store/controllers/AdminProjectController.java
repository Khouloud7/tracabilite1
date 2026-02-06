package tn.sage.store.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.CreateProjectRequest;
import tn.sage.store.dtos.responses.ProjectResponse;
import tn.sage.store.entities.Project;
import tn.sage.store.services.ProjectService;

@RestController
@RequestMapping("/api/admin/projects")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminProjectController {

    private final ProjectService service;

    @PostMapping
    public ProjectResponse create(@Valid @RequestBody CreateProjectRequest req) {
        Project p = service.create(req);
        return new ProjectResponse(p.getId(), p.getCode(), p.getName());
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
