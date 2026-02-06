package tn.sage.store.dtos.responses;

public record UserRowResponse(
        Long id,
        String matricule,
        String fullName,
        String role,
        boolean enabled
) {}
