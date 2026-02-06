// tn/sage/store/controllers/FamilyController.java
package tn.sage.store.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.CreateFamilyRequest;
import tn.sage.store.dtos.requests.UpdateFamilyRequest;
import tn.sage.store.dtos.responses.FamilyResponse;
import tn.sage.store.mappers.FamilyMapper;
import tn.sage.store.services.FamilyService;

import java.util.List;

@RestController
@RequestMapping("/api/families")
@RequiredArgsConstructor
public class FamilyController {

    private final FamilyService service;

    @PostMapping
    public FamilyResponse create(@Valid @RequestBody CreateFamilyRequest req) {
        return FamilyMapper.toResponse(service.create(req));
    }

    @GetMapping
    public List<FamilyResponse> list() {
        return service.list().stream().map(FamilyMapper::toResponse).toList();
    }

    @PutMapping("/{id}")
    public FamilyResponse update(@PathVariable Long id, @Valid @RequestBody UpdateFamilyRequest req) {
        return FamilyMapper.toResponse(service.update(id, req));
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
