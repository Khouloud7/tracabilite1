package tn.sage.store.dtos.responses;

import java.time.Instant;

public record ComponentTypeAssetResponse(
        Long id,
        String originalName,
        String contentType,
        Long sizeBytes,
        String ext,
        String url,
        Instant createdAt
) {}
