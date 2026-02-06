package tn.sage.store.services;

import com.cloudinary.Cloudinary;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;
import tn.sage.store.exceptions.ApiException;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class CloudinaryService {

    private final Cloudinary cloudinary;

    public String uploadComponentTypeImage(MultipartFile file, String partNumber) {
        try {
            if (file == null || file.isEmpty()) throw new ApiException("Image file is required");
            String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
            if (!contentType.startsWith("image/")) throw new ApiException("Only image files are allowed");

            Map<?, ?> res = cloudinary.uploader().upload(
                    file.getBytes(),
                    Map.of(
                            "folder", "sage-store/component-types",
                            "public_id", "ct_" + partNumber.trim(),
                            "overwrite", true,
                            "resource_type", "image"
                    )
            );

            Object secureUrl = res.get("secure_url");
            if (secureUrl == null) throw new ApiException("Upload failed: missing secure_url");
            return secureUrl.toString();
        } catch (Exception e) {
            throw new ApiException("Cloudinary upload failed: " + e.getMessage());
        }
    }

    // ✅ NEW: retourne aussi resourceType (raw/image/video)
    public CloudinaryUploadResult uploadComponentTypeAsset(MultipartFile file, String partNumber) {
        try {
            if (file == null || file.isEmpty()) throw new ApiException("File is required");

            String original = file.getOriginalFilename() == null ? "file" : file.getOriginalFilename().trim();
            String folder = "sage-store/component-types/ct_" + partNumber.trim() + "/assets";
            String publicId = "asset_" + System.currentTimeMillis();

            Map<?, ?> res = cloudinary.uploader().upload(
                    file.getBytes(),
                    Map.of(
                            "folder", folder,
                            "public_id", publicId,
                            "overwrite", false,
                            "resource_type", "raw",
                            "use_filename", true,
                            "unique_filename", true,
                            "access_mode", "public" // ✅ IMPORTANT

                    )
            );

            Object secureUrl = res.get("secure_url");
            Object returnedPublicId = res.get("public_id");
            Object resourceType = res.get("resource_type"); // ✅ IMPORTANT
            if (secureUrl == null || returnedPublicId == null) throw new ApiException("Upload failed");

            String contentType = file.getContentType() == null ? "application/octet-stream" : file.getContentType();
            String rt = resourceType == null ? "raw" : resourceType.toString(); // raw/image/video

            return new CloudinaryUploadResult(
                    secureUrl.toString(),
                    returnedPublicId.toString(),
                    original,
                    contentType,
                    file.getSize(),
                    rt
            );
        } catch (Exception e) {
            throw new ApiException("Cloudinary upload failed: " + e.getMessage());
        }
    }

    public byte[] downloadRawBytes(String url) {
        try {
            RestTemplate rt = new RestTemplate();
            ResponseEntity<byte[]> res = rt.getForEntity(url, byte[].class);
            if (res.getBody() == null) throw new ApiException("Empty file");
            return res.getBody();
        } catch (Exception e) {
            throw new ApiException("Download failed: " + e.getMessage());
        }
    }

    // ✅ NEW: delete correct selon resource_type réel
    public void deleteByPublicId(String publicId, String resourceType) {
        try {
            if (publicId == null || publicId.isBlank()) return;
            String rt = (resourceType == null || resourceType.isBlank()) ? "raw" : resourceType;
            cloudinary.uploader().destroy(publicId, Map.of("resource_type", rt));
        } catch (Exception e) {
            throw new ApiException("Cloudinary delete failed: " + e.getMessage());
        }
    }

    public record CloudinaryUploadResult(
            String url,
            String publicId,
            String originalName,
            String contentType,
            long sizeBytes,
            String resourceType
    ) {}
}
