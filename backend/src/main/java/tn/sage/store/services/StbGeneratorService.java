package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.entities.StbCounter;
import tn.sage.store.repositories.StbCounterRepository;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
public class StbGeneratorService {

    private final StbCounterRepository repo;

    // ✅ ddMMyy => 240126 (24 Jan 2026)
    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("ddMMyy");

    @Transactional
    public String next(LocalDate date) {
        LocalDate d = (date == null) ? LocalDate.now() : date;
        String dayCode = d.format(DAY_FMT); // ✅ ddMMyy

        StbCounter c = repo.findForUpdate(dayCode)
                .orElseGet(() -> repo.save(
                        StbCounter.builder().dayCode(dayCode).lastSeq(0).build()
                ));

        int seq = c.getLastSeq() + 1;
        c.setLastSeq(seq);

        // ✅ STB240126-001
        return "STB" + dayCode + "-" + String.format("%03d", seq);
    }

    public String dayCode(LocalDate date) {
        LocalDate d = (date == null) ? LocalDate.now() : date;
        return d.format(DAY_FMT);
    }
}
