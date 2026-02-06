package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.sage.store.config.BatchSageProperties;
import tn.sage.store.repositories.BatchSageSequenceRepository;

@Service
@RequiredArgsConstructor
public class BatchSageGeneratorService {

    private final BatchSageSequenceRepository seqRepo;
    private final BatchSageProperties props;

    public String generate() {
        long n = seqRepo.nextVal();
        String padded = String.format("%0" + props.getDigits() + "d", n);
        return props.getPrefix() + padded; // ex: REC000001
    }
}
