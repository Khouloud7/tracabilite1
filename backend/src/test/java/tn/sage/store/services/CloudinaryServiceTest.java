package tn.sage.store.services;

import com.cloudinary.Cloudinary;
import com.cloudinary.Uploader;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import tn.sage.store.exceptions.ApiException;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CloudinaryServiceTest {

    @Mock
    private Cloudinary cloudinary;

    @Mock
    private Uploader uploader;

    @InjectMocks
    private CloudinaryService cloudinaryService;

    @BeforeEach
    void setup() {
        // Utiliser lenient pour éviter l'erreur UnnecessaryStubbing
        lenient().when(cloudinary.uploader()).thenReturn(uploader);
    }

    // =========================
    // uploadComponentTypeImage
    // =========================

    @Test
    void uploadComponentTypeImage_ok() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "image.png",
                "image/png",
                "image-content".getBytes()
        );

        when(uploader.upload(any(byte[].class), anyMap()))
                .thenReturn(Map.of("secure_url", "https://cloudinary.com/image.png"));

        String url = cloudinaryService.uploadComponentTypeImage(file, "PN123");

        assertNotNull(url);
        assertEquals("https://cloudinary.com/image.png", url);
        verify(uploader).upload(any(byte[].class), anyMap());
    }

    @Test
    void uploadComponentTypeImage_fail_notImage() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "file.txt",
                "text/plain",
                "text".getBytes()
        );

        ApiException ex = assertThrows(
                ApiException.class,
                () -> cloudinaryService.uploadComponentTypeImage(file, "PN123")
        );

        assertTrue(ex.getMessage().contains("Only image files"));
    }

    // =========================
    // uploadComponentTypeAsset
    // =========================

    @Test
    void uploadComponentTypeAsset_ok() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "manual.pdf",
                "application/pdf",
                "pdf-content".getBytes()
        );

        when(uploader.upload(any(byte[].class), anyMap()))
                .thenReturn(Map.of(
                        "secure_url", "https://cloudinary.com/manual.pdf",
                        "public_id", "asset_123",
                        "resource_type", "raw"
                ));

        CloudinaryService.CloudinaryUploadResult result =
                cloudinaryService.uploadComponentTypeAsset(file, "PN999");

        assertNotNull(result);
        assertEquals("https://cloudinary.com/manual.pdf", result.url());
        assertEquals("asset_123", result.publicId());
        assertEquals("manual.pdf", result.originalName());
        assertEquals("application/pdf", result.contentType());
        assertEquals("raw", result.resourceType());
    }

    @Test
    void uploadComponentTypeAsset_fail_emptyFile() {
        ApiException ex = assertThrows(
                ApiException.class,
                () -> cloudinaryService.uploadComponentTypeAsset(null, "PN999")
        );

        assertTrue(ex.getMessage().contains("File is required"));
    }

    // =========================
    // deleteByPublicId
    // =========================

    @Test
    void deleteByPublicId_ok() throws Exception {
        // destroy() retourne un Map, pas void
        when(uploader.destroy(eq("asset_123"), anyMap()))
                .thenReturn(Map.of("result", "ok"));

        cloudinaryService.deleteByPublicId("asset_123", "raw");

        verify(uploader).destroy(
                eq("asset_123"),
                argThat(map -> "raw".equals(map.get("resource_type")))
        );
    }

    @Test
    void deleteByPublicId_ignoreBlankId() throws Exception {
        cloudinaryService.deleteByPublicId("", "raw");

        verify(uploader, never()).destroy(anyString(), anyMap());
    }
}