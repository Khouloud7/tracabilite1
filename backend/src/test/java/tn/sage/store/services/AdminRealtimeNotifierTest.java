package tn.sage.store.services;


import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import tn.sage.store.dtos.ws.ConsumptionIssueAlert;
import tn.sage.store.entities.Batch;
import tn.sage.store.entities.ConsumptionIssue;
import tn.sage.store.entities.StockItem;
import tn.sage.store.entities.User;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class AdminRealtimeNotifierTest {

    @Mock
    private SimpMessagingTemplate messaging;

    @InjectMocks
    private AdminRealtimeNotifier notifier;

    private ConsumptionIssue issue;

    @BeforeEach
    void setup() {
        // Reporter
        User reporter = User.builder()
                .id(1L)
                .matricule("USR01")
                .fullName("John Doe")
                .build();

        // Batch
        Batch batch = new Batch();
        batch.setBatchSage("BN001");

        // Stock item
        StockItem item = new StockItem();
        item.setPartNumber("PN001");
        item.setSerialNumber("SN001");
        item.setRemainingQty(50);
        item.setBatch(batch);

        // Consumption issue
        issue = ConsumptionIssue.builder()
                .id(10L)
                .createdAt(Instant.now())
                .attemptedQty(5)
                .message("Wrong consumption")
                .reportedBy(reporter)
                .stockItem(item)
                .build();
    }

    @Test
    void issueReported_shouldSendAlertToAdminTopic() {
        // WHEN
        notifier.issueReported(issue);

        // THEN
        ArgumentCaptor<ConsumptionIssueAlert> captor =
                ArgumentCaptor.forClass(ConsumptionIssueAlert.class);

        verify(messaging).convertAndSend(
                org.mockito.ArgumentMatchers.eq("/topic/admin/consumption-issues"),
                captor.capture()
        );

        ConsumptionIssueAlert alert = captor.getValue();

        assertEquals(issue.getId(), alert.id());
        assertEquals(issue.getCreatedAt(), alert.createdAt());
        assertEquals("PN001", alert.partNumber());
        assertEquals("BN001", alert.batchSage());
        assertEquals("SN001", alert.serialNumber());
        assertEquals(5, alert.attemptedQty());
        assertEquals(50, alert.currentRemainingQty());
        assertEquals("USR01", alert.reporterMatricule());
        assertEquals("John Doe", alert.reporterFullName());
        assertEquals("Wrong consumption", alert.message());
    }
}