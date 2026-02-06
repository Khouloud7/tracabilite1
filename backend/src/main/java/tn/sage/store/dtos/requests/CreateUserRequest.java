package tn.sage.store.dtos.requests;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import tn.sage.store.entities.enums.Role;

public record CreateUserRequest(
        @NotBlank String matricule,
        @NotBlank String fullName,
        @NotBlank String department,
        @NotNull Role role
) {}
