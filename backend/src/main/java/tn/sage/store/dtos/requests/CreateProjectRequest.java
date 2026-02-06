package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotBlank;

public record CreateProjectRequest(
        @NotBlank String name
) {}
