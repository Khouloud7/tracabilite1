package tn.sage.store.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.CreateComponentTypeRequest;
import tn.sage.store.dtos.requests.UpdateComponentTypeRequest;
import tn.sage.store.dtos.responses.ComponentTypeResponse;
import tn.sage.store.mappers.ComponentTypeMapper;
import tn.sage.store.services.ComponentTypeService;

import java.util.List;

@RestController
@RequestMapping("/api/component-types")
@RequiredArgsConstructor
public class ComponentTypeController {

    private final ComponentTypeService service;

    @PostMapping
    public ComponentTypeResponse create(@Valid @RequestBody CreateComponentTypeRequest req) {
        return ComponentTypeMapper.toResponse(service.create(req));
    }

    @GetMapping
    public List<ComponentTypeResponse> list() {
        return service.list().stream().map(ComponentTypeMapper::toResponse).toList();
    }

    @GetMapping("/{partNumber}")
    public ComponentTypeResponse getOne(@PathVariable String partNumber) {
        return ComponentTypeMapper.toResponse(service.getOrThrow(partNumber));
    }

    // ✅ UPDATE
    @PutMapping("/{partNumber}")
    public ComponentTypeResponse update(
            @PathVariable String partNumber,
            @Valid @RequestBody UpdateComponentTypeRequest req
    ) {
        return ComponentTypeMapper.toResponse(service.update(partNumber, req));
    }

    @DeleteMapping("/{partNumber}")
    public void delete(@PathVariable String partNumber) {
        service.delete(partNumber);
    }
}
