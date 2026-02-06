package tn.sage.store.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tn.sage.store.config.BatchSageProperties;
import tn.sage.store.repositories.BatchSageSequenceRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BatchSageGeneratorServiceTest {

    @Mock
    private BatchSageSequenceRepository seqRepo;

    @Mock
    private BatchSageProperties props;

    @InjectMocks
    private BatchSageGeneratorService service;

    @Test
    void generate_shouldReturnPrefixedAndPaddedBatchSage() {
        // GIVEN
        when(seqRepo.nextVal()).thenReturn(1L);
        when(props.getPrefix()).thenReturn("REC");
        when(props.getDigits()).thenReturn(6);

        // WHEN
        String result = service.generate();

        // THEN
        assertEquals("REC000001", result);
    }

    @Test
    void generate_shouldPadCorrectlyForLargeNumber() {
        // GIVEN
        when(seqRepo.nextVal()).thenReturn(123L);
        when(props.getPrefix()).thenReturn("BATCH-");
        when(props.getDigits()).thenReturn(5);

        // WHEN
        String result = service.generate();

        // THEN
        assertEquals("BATCH-00123", result);
    }
}