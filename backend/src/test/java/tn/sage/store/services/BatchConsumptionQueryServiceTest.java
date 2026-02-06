package tn.sage.store.services;




import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tn.sage.store.dtos.responses.BatchDetailsLineResponse;
import tn.sage.store.dtos.responses.BatchDetailsResponse;
import tn.sage.store.entities.*;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.BatchConsumptionRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BatchConsumptionQueryServiceTest {

    @Mock
    private BatchConsumptionRepository repo;

    @InjectMocks
    private BatchConsumptionQueryService service;

    private BatchConsumption batchConsumption;

    @BeforeEach
    void setup() {
        // User who printed
        User creator = User.builder()
                .id(1L)
                .matricule("USR01")
                .fullName("John Doe")
                .build();

        // Trace log
        TraceabilityLog trace = TraceabilityLog.builder()
                .id(100L)
                .build();

        // Stock item
        StockItem stockItem = StockItem.builder()
                .id(200L)
                .build();

        // Line
        BatchConsumptionLine line = BatchConsumptionLine.builder()
                .traceLog(trace)
                .stockItem(stockItem)
                .partNumber("PN001")
                .batchSage("BN001")
                .serialNumber("SN001")
                .qtyConsumed(5)
                .remainingAfter(45)
                .build();

        batchConsumption = BatchConsumption.builder()
                .stbCode("STB-001")
                .componentTypeCode("COMP-A")
                .project("PROJ-X")
                .createdBy(creator)
                .createdAt(Instant.now())
                .lines(List.of(line))
                .build();
    }

    @Test
    void getByStb_shouldThrowException_whenStbCodeIsNull() {
        assertThrows(ApiException.class, () -> service.getByStb(null));
    }

    @Test
    void getByStb_shouldThrowException_whenStbCodeIsBlank() {
        assertThrows(ApiException.class, () -> service.getByStb("   "));
    }

    @Test
    void getByStb_shouldThrowException_whenStbUnknown() {
        when(repo.findOneWithLinesByStb("STB-404"))
                .thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class,
                () -> service.getByStb("STB-404"));

        assertTrue(ex.getMessage().contains("Unknown STB"));
    }

    @Test
    void getByStb_shouldReturnBatchDetailsResponse_whenStbExists() {
        // GIVEN
        when(repo.findOneWithLinesByStb("STB-001"))
                .thenReturn(Optional.of(batchConsumption));

        // WHEN
        BatchDetailsResponse resp = service.getByStb("STB-001");

        // THEN
        assertEquals("STB-001", resp.stbCode());
        assertEquals("COMP-A", resp.componentTypeCode());
        assertEquals("PROJ-X", resp.project());
        assertEquals("John Doe (USR01)", resp.printedBy());
        assertEquals(1, resp.lines().size());

        BatchDetailsLineResponse line = resp.lines().get(0);

        assertEquals(100L, line.traceId());
        assertEquals(200L, line.stockItemId());
        assertEquals("PN001", line.partNumber());
        assertEquals("BN001", line.batchSage());
        assertEquals("SN001", line.serialNumber());
        assertEquals(5, line.qtyConsumed());
        assertEquals(45, line.remainingAfter());
    }

    @Test
    void getByStb_shouldHandleNullCreatedBy() {
        batchConsumption.setCreatedBy(null);

        when(repo.findOneWithLinesByStb("STB-001"))
                .thenReturn(Optional.of(batchConsumption));

        BatchDetailsResponse resp = service.getByStb("STB-001");

        assertNull(resp.printedBy());
    }

    @Test
    void getByStb_shouldHandleNullTraceLogAndStockItem() {
        BatchConsumptionLine line = batchConsumption.getLines().get(0);
        line.setTraceLog(null);
        line.setStockItem(null);

        when(repo.findOneWithLinesByStb("STB-001"))
                .thenReturn(Optional.of(batchConsumption));

        BatchDetailsResponse resp = service.getByStb("STB-001");

        BatchDetailsLineResponse lr = resp.lines().get(0);
        assertNull(lr.traceId());
        assertNull(lr.stockItemId());
    }
}