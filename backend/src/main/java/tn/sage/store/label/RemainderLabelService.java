package tn.sage.store.label;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.entities.ComponentType;
import tn.sage.store.entities.StockItem;
import tn.sage.store.repositories.ComponentTypeRepository;
import tn.sage.store.repositories.StockItemRepository;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class RemainderLabelService {

    private final RemainderLabelRepository repo;
    private final StockItemRepository stockRepo;
    private final ComponentTypeRepository componentTypeRepo;

    @Transactional
    public void syncForStockItem(Long stockItemId) {
        StockItem it = stockRepo.findById(stockItemId)
                .orElseThrow(() -> new RuntimeException("Stock item not found: " + stockItemId));

        if (it.getRemainingQty() <= 0) {
            repo.deleteByStockItemId(stockItemId);
            it.setHasRemainderPdf(false);
            stockRepo.save(it);
            return;
        }

        ComponentType ct = componentTypeRepo.findById(it.getPartNumber())
                .orElseThrow(() -> new RuntimeException("Component type not found: " + it.getPartNumber()));

        try {
            byte[] pdf = RemainderPdfGenerator.generate(
                    new RemainderPdfGenerator.RemainderPdfPayload(
                            Instant.now(),
                            null,
                            it.getPartNumber(),
                            ct.getSupplier(),
                            ct.getDescription(),
                            ct.getRotation(),
                            ct.getPlisMax(),
                            ct.getLargeur(),
                            it.getBatch(),     // batch "SAGE" ou batch fournisseur selon ton modèle
                            it.getSerialNumber(),  // série / lot
                            it.getRemainingQty()
                    )
            );

            repo.findByStockItemId(stockItemId).ifPresentOrElse(existing -> {
                existing.setPdfBytes(pdf);
                existing.setCreatedAt(Instant.now());
                repo.save(existing);
            }, () -> {
                repo.save(RemainderLabel.builder()
                        .stockItemId(stockItemId)
                        .pdfBytes(pdf)
                        .createdAt(Instant.now())
                        .build());
            });

            it.setHasRemainderPdf(true);
            stockRepo.save(it);

        } catch (Exception e) {
            throw new RuntimeException("Failed to generate remainder PDF", e);
        }
    }

    @Transactional(readOnly = true)
    public byte[] downloadPdf(Long stockItemId) {
        return repo.findByStockItemId(stockItemId)
                .orElseThrow(() -> new RuntimeException("No remainder PDF for stockItemId=" + stockItemId))
                .getPdfBytes();
    }
}
