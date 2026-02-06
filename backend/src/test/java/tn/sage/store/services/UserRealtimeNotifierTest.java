package tn.sage.store.services;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import tn.sage.store.dtos.ws.ConsumptionIssueResolvedAlert;
import tn.sage.store.entities.*;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

class UserRealtimeNotifierTest {

    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private UserRealtimeNotifier notifier;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    void issueResolvedForReporter_shouldSendAlertToCorrectUserTopic() {
        // ===== GIVEN =====
        User reporter = new User();
        reporter.setMatricule("EMP123");

        Batch batch = new Batch();
        batch.setBatchSage("BATCH-001");

        StockItem stockItem = new StockItem();
        stockItem.setPartNumber("PN-456");
        stockItem.setSerialNumber("SN-789");
        stockItem.setBatch(batch);

        Instant resolvedAt = Instant.now();

        ConsumptionIssue issue = ConsumptionIssue.builder()
                .id(10L)
                .stockItem(stockItem)
                .reportedBy(reporter)
                .attemptedQty(50)
                .correctedRemainingQty(5.0)
                .resolvedAt(resolvedAt)
                .build();

        boolean accepted = true;
        String adminNote = "Correction validée";

        // ===== WHEN =====
        notifier.issueResolvedForReporter(issue, accepted, adminNote);

        // ===== THEN =====
        ArgumentCaptor<String> topicCaptor = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<ConsumptionIssueResolvedAlert> alertCaptor =
                ArgumentCaptor.forClass(ConsumptionIssueResolvedAlert.class);

        verify(messagingTemplate, times(1))
                .convertAndSend(topicCaptor.capture(), alertCaptor.capture());

        // Vérification du topic
        assertThat(topicCaptor.getValue())
                .isEqualTo("/topic/users/EMP123/consumption-issues-resolved");

        // Vérification du contenu de l'alerte
        ConsumptionIssueResolvedAlert alert = alertCaptor.getValue();

        assertThat(alert.id()).isEqualTo(10L);
        assertThat(alert.accepted()).isTrue();
        assertThat(alert.partNumber()).isEqualTo("PN-456");
        assertThat(alert.batchSage()).isEqualTo("BATCH-001");
        assertThat(alert.serialNumber()).isEqualTo("SN-789");
        assertThat(alert.attemptedQty()).isEqualTo(50);
        assertThat(alert.correctedRemainingQty()).isEqualTo(5.0);
        assertThat(alert.adminNote()).isEqualTo("Correction validée");
        assertThat(alert.resolvedAt()).isEqualTo(resolvedAt);

    }
}