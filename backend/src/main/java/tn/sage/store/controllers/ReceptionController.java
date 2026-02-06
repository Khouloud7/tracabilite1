package tn.sage.store.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.CreateReceptionRequest;
import tn.sage.store.dtos.responses.BatchResponse;
import tn.sage.store.mappers.BatchMapper;
import tn.sage.store.security.UserDetailsImpl;
import tn.sage.store.services.ReceptionService;

@RestController
@RequestMapping("/api/receptions")
@RequiredArgsConstructor
public class ReceptionController {

    private final ReceptionService service;
@PostMapping
public BatchResponse receive(@AuthenticationPrincipal UserDetailsImpl principal,
                             @Valid @RequestBody CreateReceptionRequest req) {
    return BatchMapper.toResponse(service.receive(req, principal.getUser()));
}

}
