package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.util.UriUtils;
import tn.sage.store.dtos.responses.ComponentTypeAssetResponse;
import tn.sage.store.entities.ComponentType;
import tn.sage.store.entities.ComponentTypeAsset;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.ComponentTypeAssetRepository;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ComponentTypeAssetService {

    private final ComponentTypeService componentTypeService;
    private final ComponentTypeAssetRepository assetRepo;
    private final CloudinaryService cloudinaryService;

    public List<ComponentTypeAssetResponse> list(String partNumber) {
        return assetRepo.findByComponentType_PartNumberOrderByCreatedAtDesc(partNumber)
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public ComponentTypeAssetResponse upload(String partNumber, MultipartFile file) {
        ComponentType ct = componentTypeService.getOrThrow(partNumber);

        var up = cloudinaryService.uploadComponentTypeAsset(file, partNumber);

        String ext = extractExt(up.originalName());
        String resourceType = (up.resourceType() == null || up.resourceType().isBlank()) ? "raw" : up.resourceType();

        ComponentTypeAsset asset = ComponentTypeAsset.builder()
                .componentType(ct)
                .originalName(up.originalName())
                .contentType(up.contentType())
                .sizeBytes(up.sizeBytes())
                .ext(ext)
                .url(up.url())
                .publicId(up.publicId())
                .resourceType(resourceType) // ✅ NEW
                .build();

        assetRepo.save(asset);
        return toResponse(asset);
    }

    @Transactional
    public void delete(String partNumber, Long assetId) {
        ComponentTypeAsset asset = getAssetOrThrow(partNumber, assetId);

        // ✅ delete correct selon resourceType
        cloudinaryService.deleteByPublicId(asset.getPublicId(), asset.getResourceType());

        assetRepo.delete(asset);
    }

    private ComponentTypeAsset getAssetOrThrow(String partNumber, Long assetId) {
        ComponentTypeAsset asset = assetRepo.findById(assetId)
                .orElseThrow(() -> new ApiException("Asset not found: " + assetId));

        if (!asset.getComponentType().getPartNumber().equals(partNumber)) {
            throw new ApiException("Asset does not belong to this component type");
        }
        return asset;
    }

    private ComponentTypeAssetResponse toResponse(ComponentTypeAsset a) {
        return new ComponentTypeAssetResponse(
                a.getId(),
                a.getOriginalName(),
                a.getContentType(),
                a.getSizeBytes(),
                a.getExt(),
                a.getUrl(),
                a.getCreatedAt()
        );
    }

    private String extractExt(String name) {
        if (name == null) return null;
        int i = name.lastIndexOf('.');
        if (i < 0 || i == name.length() - 1) return null;
        return name.substring(i + 1).toLowerCase();
    }

    private String ensureExt(String name, String ext) {
        if (name == null || name.isBlank()) {
            return "asset" + (ext != null && !ext.isBlank() ? "." + ext : "");
        }
        if (ext == null || ext.isBlank()) return name;

        String lower = name.toLowerCase();
        if (lower.endsWith("." + ext.toLowerCase())) return name;

        // si déjà une extension, ne pas toucher
        int dot = name.lastIndexOf('.');
        if (dot > 0 && dot < name.length() - 1) return name;

        return name + "." + ext;
    }

    private MediaType safeMediaType(String ct) {
        try {
            if (ct != null && !ct.isBlank()) return MediaType.parseMediaType(ct);
        } catch (Exception ignored) {}
        return MediaType.APPLICATION_OCTET_STREAM;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> download(String partNumber, Long assetId) {

        ComponentTypeAsset asset = assetRepo.findById(assetId)
                .orElseThrow(() -> new ApiException("Asset not found: " + assetId));

        if (!asset.getComponentType().getPartNumber().equals(partNumber)) {
            throw new ApiException("Asset does not belong to this component type");
        }

        byte[] bytes = cloudinaryService.downloadRawBytes(asset.getUrl());

        String ct = asset.getContentType();
        MediaType mt;
        try {
            mt = (ct != null && !ct.isBlank()) ? MediaType.parseMediaType(ct) : MediaType.APPLICATION_OCTET_STREAM;
        } catch (Exception e) {
            mt = MediaType.APPLICATION_OCTET_STREAM;
        }

        // ✅ filename safe + UTF-8 (évite 400)
        String filename = asset.getOriginalName();
        if (filename == null || filename.isBlank()) {
            filename = "asset_" + assetId;
        }
        // assure extension si manquante
        if (asset.getExt() != null && !asset.getExt().isBlank()) {
            String ext = asset.getExt().toLowerCase();
            String lower = filename.toLowerCase();
            if (!lower.endsWith("." + ext) && !lower.contains(".")) {
                filename = filename + "." + ext;
            }
        }

        ContentDisposition cd = ContentDisposition.attachment()
                .filename(filename, StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(mt)
                .header(HttpHeaders.CONTENT_DISPOSITION, cd.toString())
                .contentLength(bytes.length)
                .cacheControl(CacheControl.noCache())
                .body(bytes);
    }

    // ✅ Inline preview
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> viewInline(String partNumber, Long assetId) {
        ComponentTypeAsset asset = getAssetOrThrow(partNumber, assetId);

        byte[] bytes = cloudinaryService.downloadRawBytes(asset.getUrl());
        MediaType mt = safeMediaType(asset.getContentType());

        String filename = ensureExt(asset.getOriginalName(), asset.getExt());
        ContentDisposition cd = ContentDisposition.inline()
                .filename(filename, StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(mt)
                .cacheControl(CacheControl.noCache())
                .header(HttpHeaders.CONTENT_DISPOSITION, cd.toString())
                .body(bytes);
    }

    // ✅ Blob content (sans Content-Disposition)
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> content(String partNumber, Long assetId) {
        ComponentTypeAsset asset = getAssetOrThrow(partNumber, assetId);

        byte[] bytes = cloudinaryService.downloadRawBytes(asset.getUrl());
        MediaType mt = safeMediaType(asset.getContentType());

        return ResponseEntity.ok()
                .contentType(mt)
                .cacheControl(CacheControl.noCache())
                .body(bytes);
    }
}
