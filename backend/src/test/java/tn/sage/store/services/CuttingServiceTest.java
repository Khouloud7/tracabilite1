package tn.sage.store.services;


import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import tn.sage.store.dtos.requests.ConsumeStockByKeyRequest;
import tn.sage.store.entities.Batch;
import tn.sage.store.entities.StockItem;
import tn.sage.store.entities.User;
import tn.sage.store.entities.enums.StockStatus;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.StockItemRepository;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;


@ExtendWith(MockitoExtension.class)
class CuttingServiceTest {

    @Mock
    private StockItemRepository stockRepo;

    @Mock
    private TraceabilityService trace;

    @InjectMocks
    private CuttingService cuttingService;

    private User actor;
    private StockItem stockItem;

    @BeforeEach
    void setup() {
        actor = User.builder()
                .id(1L)
                .matricule("USR01")
                .fullName("Test User")
                .build();

        Batch batch = new Batch();
        batch.setBatchSage("BN1"); // ✅ IMPORTANT

        stockItem = new StockItem();
        stockItem.setPartNumber("PN1");
        stockItem.setSerialNumber("SN1");
        stockItem.setRemainingQty(10);
        stockItem.setStatus(StockStatus.AVAILABLE);
        stockItem.setBatch(batch); // ✅ IMPORTANT
    }

    /* ============================================================
       SUCCESS - PARTIAL CONSUMPTION
       ============================================================ */

    @Test
    void consumeByKey_success_partialConsumption() {

        ConsumeStockByKeyRequest req = new ConsumeStockByKeyRequest(
                "PN1",
                "BN1",
                "SN1",
                3,
                0,
                "PROJ1",
                "cutting"
        );

        when(stockRepo.findByPartNumberAndSerialNumberAndBatch_BatchSageAndStatus(
                "PN1", "SN1", "BN1", StockStatus.AVAILABLE
        )).thenReturn(Optional.of(stockItem));

        when(stockRepo.save(any(StockItem.class))).thenAnswer(i -> i.getArgument(0));

        StockItem result = cuttingService.consumeByKey(req, actor);

        assertNotNull(result);
        assertEquals(7, result.getRemainingQty());
        assertEquals(StockStatus.AVAILABLE, result.getStatus());
        assertEquals(actor, result.getUpdatedBy());

        verify(trace).log(
                eq(TraceEventType.CONSUME_CUTTING),
                eq("PN1"),
                eq("BN1"),
                eq("SN1"),
                eq(-3.0),
                eq(7.0),
                eq(actor),
                eq("PROJ1"),
                eq("cutting")
        );
    }

    /* ============================================================
       SUCCESS - FULL CONSUMPTION
       ============================================================ */

    @Test
    void consumeByKey_success_fullConsumption() {

        ConsumeStockByKeyRequest req = new ConsumeStockByKeyRequest(
                "PN1",
                "BN1",
                "SN1",
                10,
                0,
                null,
                null
        );

        when(stockRepo.findByPartNumberAndSerialNumberAndBatch_BatchSageAndStatus(
                "PN1", "SN1", "BN1", StockStatus.AVAILABLE
        )).thenReturn(Optional.of(stockItem));

        when(stockRepo.save(any(StockItem.class))).thenAnswer(i -> i.getArgument(0));

        StockItem result = cuttingService.consumeByKey(req, actor);

        assertEquals(0, result.getRemainingQty());
        assertEquals(StockStatus.CONSUMED, result.getStatus());

        verify(trace).log(
                eq(TraceEventType.CONSUME_CUTTING),
                eq("PN1"),
                eq("BN1"),
                eq("SN1"),
                eq(-10.0),
                eq(0.0),
                eq(actor),
                isNull(),
                isNull()
        );
    }

    /* ============================================================
       FAILURE CASES
       ============================================================ */

    @Test
    void consumeByKey_actorNull_shouldThrow() {
        ConsumeStockByKeyRequest req = new ConsumeStockByKeyRequest(
                "PN1", "BN1", "SN1", 1, 0, null, null
        );

        ApiException ex = assertThrows(
                ApiException.class,
                () -> cuttingService.consumeByKey(req, null)
        );

        assertEquals("Authenticated user is required", ex.getMessage());
    }

    @Test
    void consumeByKey_qtyGreaterThanRemaining_shouldThrow() {
        ConsumeStockByKeyRequest req = new ConsumeStockByKeyRequest(
                "PN1", "BN1", "SN1", 20, 0, null, null
        );

        when(stockRepo.findByPartNumberAndSerialNumberAndBatch_BatchSageAndStatus(
                "PN1", "SN1", "BN1", StockStatus.AVAILABLE
        )).thenReturn(Optional.of(stockItem));

        ApiException ex = assertThrows(
                ApiException.class,
                () -> cuttingService.consumeByKey(req, actor)
        );

        assertTrue(ex.getMessage().contains("qty cannot be greater"));
        verify(stockRepo, never()).save(any());
        verify(trace, never()).log(any(), any(), any(), any(), anyDouble(), anyDouble(), any(), any(), any());
    }
}