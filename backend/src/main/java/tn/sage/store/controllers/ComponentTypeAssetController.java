package tn.sage.store.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.sage.store.dtos.responses.ComponentTypeAssetResponse;
import tn.sage.store.services.ComponentTypeAssetService;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/component-types")
public class ComponentTypeAssetController {

    private final ComponentTypeAssetService service;

    @GetMapping("/{partNumber}/assets")
    public List<ComponentTypeAssetResponse> list(@PathVariable String partNumber) {
        return service.list(partNumber);
    }

    @PostMapping(value = "/{partNumber}/assets", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ComponentTypeAssetResponse upload(
            @PathVariable String partNumber,
            @RequestPart("file") MultipartFile file
    ) {
        return service.upload(partNumber, file);
    }

    @GetMapping("/{partNumber}/assets/{assetId}/download")
    public ResponseEntity<byte[]> download(
            @PathVariable String partNumber,
            @PathVariable Long assetId
    ) {
        return service.download(partNumber, assetId);
    }

    @GetMapping("/{partNumber}/assets/{assetId}/view")
    public ResponseEntity<byte[]> view(@PathVariable String partNumber, @PathVariable Long assetId) {
        return service.viewInline(partNumber, assetId);
    }

    @GetMapping("/{partNumber}/assets/{assetId}/content")
    public ResponseEntity<byte[]> content(@PathVariable String partNumber, @PathVariable Long assetId) {
        return service.content(partNumber, assetId);
    }

    @DeleteMapping("/{partNumber}/assets/{assetId}")
    public void delete(@PathVariable String partNumber, @PathVariable Long assetId) {
        service.delete(partNumber, assetId);
    }
}
