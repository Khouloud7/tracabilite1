package tn.sage.store.services;



import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import tn.sage.store.dtos.requests.CreateFamilyRequest;
import tn.sage.store.dtos.requests.UpdateFamilyRequest;
import tn.sage.store.entities.Family;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.FamilyRepository;


import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
class FamilyServiceTest {

    @InjectMocks
    private FamilyService familyService;

    @Mock
    private FamilyRepository familyRepository;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    // ================= CREATE =================

    @Test
    void create_family_success() {
        CreateFamilyRequest req = new CreateFamilyRequest("  Electronics  ");

        when(familyRepository.existsByNameIgnoreCase("Electronics")).thenReturn(false);
        when(familyRepository.save(any(Family.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Family result = familyService.create(req);

        assertNotNull(result);
        assertEquals("Electronics", result.getName());
        verify(familyRepository, times(1)).save(any(Family.class));
    }

    @Test
    void create_family_already_exists() {
        CreateFamilyRequest req = new CreateFamilyRequest("Food");

        when(familyRepository.existsByNameIgnoreCase("Food")).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class,
                () -> familyService.create(req));

        assertEquals("La famille existe déjà : Food", ex.getMessage());
        verify(familyRepository, never()).save(any());
    }

    // ================= LIST =================

    @Test
    void list_families() {
        when(familyRepository.findAll())
                .thenReturn(List.of(
                        Family.builder().id(1L).name("A").build(),
                        Family.builder().id(2L).name("B").build()
                ));

        List<Family> result = familyService.list();

        assertEquals(2, result.size());
        verify(familyRepository, times(1)).findAll();
    }

    // ================= GET =================

    @Test
    void get_family_success() {
        Family family = Family.builder().id(1L).name("Books").build();

        when(familyRepository.findById(1L))
                .thenReturn(Optional.of(family));

        Family result = familyService.getOrThrow(1L);

        assertEquals("Books", result.getName());
    }

    @Test
    void get_family_not_found() {
        when(familyRepository.findById(99L))
                .thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class,
                () -> familyService.getOrThrow(99L));

        assertEquals("Famille introuvable (id = 99)", ex.getMessage());
    }

    // ================= UPDATE =================

    @Test
    void update_family_success() {
        Family existing = Family.builder().id(1L).name("Old").build();
        UpdateFamilyRequest req = new UpdateFamilyRequest("New");

        when(familyRepository.findById(1L))
                .thenReturn(Optional.of(existing));
        when(familyRepository.existsByNameIgnoreCase("New"))
                .thenReturn(false);
        when(familyRepository.save(any(Family.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Family result = familyService.update(1L, req);

        assertEquals("New", result.getName());
        verify(familyRepository, times(1)).save(existing);
    }

    @Test
    void update_family_duplicate_name() {
        Family existing = Family.builder().id(1L).name("Old").build();
        UpdateFamilyRequest req = new UpdateFamilyRequest("Food");

        when(familyRepository.findById(1L))
                .thenReturn(Optional.of(existing));
        when(familyRepository.existsByNameIgnoreCase("Food"))
                .thenReturn(true);

        ApiException ex = assertThrows(ApiException.class,
                () -> familyService.update(1L, req));

        assertEquals("La famille existe déjà : Food", ex.getMessage());
        verify(familyRepository, never()).save(any());
    }

    // ================= DELETE =================

    @Test
    void delete_family_success() {
        Family existing = Family.builder().id(1L).name("DeleteMe").build();

        when(familyRepository.findById(1L))
                .thenReturn(Optional.of(existing));
        doNothing().when(familyRepository).delete(existing);

        assertDoesNotThrow(() -> familyService.delete(1L));
        verify(familyRepository, times(1)).delete(existing);
    }

    @Test
    void delete_family_not_found() {
        when(familyRepository.findById(1L))
                .thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class,
                () -> familyService.delete(1L));

        assertEquals("Famille introuvable (id = 1)", ex.getMessage());
        verify(familyRepository, never()).delete(any());
    }
}