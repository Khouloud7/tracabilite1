package tn.sage.store.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.sage.store.services.CloudinaryService;

import java.util.Map;

@RestController
@RequestMapping("/api/uploads")
@RequiredArgsConstructor
public class UploadController {

    private final CloudinaryService cloudinaryService;

    @PostMapping(value = "/component-type-image/{partNumber}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> uploadComponentTypeImage(
            @PathVariable String partNumber,
            @RequestPart("file") MultipartFile file
    ) {
        String url = cloudinaryService.uploadComponentTypeImage(file, partNumber);
        return Map.of("url", url);
    }
}
