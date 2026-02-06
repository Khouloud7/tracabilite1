package tn.sage.store.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.responses.ProjectResponse;
import tn.sage.store.services.ProjectService;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN','LOGISTICS','ENGINEERING')")
public class ProjectController {

    private final ProjectService service;

    @GetMapping
    public List<ProjectResponse> list() {
        return service.list().stream()
                .map(p -> new ProjectResponse(p.getId(), p.getCode(), p.getName()))
                .toList();
    }
}
