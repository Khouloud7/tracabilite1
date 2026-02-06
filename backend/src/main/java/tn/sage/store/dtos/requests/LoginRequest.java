package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank String matricule,
        @NotBlank String password
) {}
