package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.CreateReceptionRequest;
import tn.sage.store.dtos.requests.ReceptionLineRequest;
import tn.sage.store.entities.Batch;
import tn.sage.store.entities.ComponentType;
import tn.sage.store.entities.StockItem;
import tn.sage.store.entities.User;
import tn.sage.store.entities.enums.StockStatus;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.BatchRepository;
import tn.sage.store.repositories.StockItemRepository;

import java.time.Instant;
import java.util.HashSet;

@Service
@RequiredArgsConstructor
public class ReceptionService {

    private final ComponentTypeService componentTypeService;
    private final BatchRepository batchRepo;
    private final StockItemRepository stockRepo;
    private final TraceabilityService trace;

    @Transactional
    public Batch receive(CreateReceptionRequest req, User actor) {

        if (actor == null || actor.getId() == null) {
            throw new ApiException("Authenticated user is required");
        }

        if (req.partNumber() == null || req.partNumber().isBlank()) {
            throw new ApiException("partNumber is required");
        }

        ComponentType ct = componentTypeService.getOrThrow(req.partNumber().trim());

        if (req.lines() == null || req.lines().isEmpty()) {
            throw new ApiException("lines are required (each item must have batchNumber + serialNumber)");
        }

        String refBatchNumber = normalize(req.lines().get(0).batchNumber());
        if (refBatchNumber.isEmpty()) throw new ApiException("batchNumber is required");

        validateBatch(ct, refBatchNumber);

        Batch batch = batchRepo
                .findByComponentType_PartNumberAndBatchSage(ct.getPartNumber(), refBatchNumber)
                .orElseGet(() -> batchRepo.save(Batch.builder()
                        .componentType(ct)
                        .batchSupplier(req.batchSupplier() == null ? null : req.batchSupplier().trim())
                        .batchSage(refBatchNumber)
                        .createdAt(Instant.now())
                        .build()));

        HashSet<String> seen = new HashSet<>();

        for (ReceptionLineRequest line : req.lines()) {

            String bn = normalize(line.batchNumber());
            String sn = normalize(line.serialNumber());

            if (bn.isEmpty()) throw new ApiException("batchNumber is required");
            if (sn.isEmpty()) throw new ApiException("serialNumber is required");

            if (!bn.equals(refBatchNumber)) {
                throw new ApiException("All scanned items must have the same batchNumber in one reception. "
                        + "Expected=" + refBatchNumber + " got=" + bn);
            }

            validateSerial(ct, sn);

            String key = bn + "|" + sn;
            if (!seen.add(key)) {
                throw new ApiException("Duplicate (batchNumber, serialNumber) in request: " + key);
            }

            if (stockRepo.existsByPartNumberAndSerialNumber(ct.getPartNumber(), sn)) {
                throw new ApiException("Serial already exists in stock for partNumber=" + ct.getPartNumber() + " : " + sn);
            }

            double qty = (line.qty() == null) ? 1.0 : line.qty();
            if (!Double.isFinite(qty) || qty <= 0) {
                throw new ApiException("qty must be > 0 for serialNumber=" + sn);
            }

            StockItem si = stockRepo.save(StockItem.builder()
                    .batch(batch)
                    .partNumber(ct.getPartNumber())
                    .serialNumber(sn)
                    .receivedQty(qty)
                    .remainingQty(qty)
                    .status(StockStatus.AVAILABLE)
                    .createdAt(Instant.now())

                    // ✅ audit
                    .createdBy(actor)
                    .updatedBy(actor)
                    .updatedAt(Instant.now())
                    .build());

            // ✅ traceability avec actor_id
            trace.log(
                    TraceEventType.RECEPTION,
                    ct.getPartNumber(),
                    batch.getBatchSage(),
                    si.getSerialNumber(),
                    +qty,
                    si.getRemainingQty(),
                    actor,              // ✅ User
                    null,
                    "Reception item"
            );
        }

        return batch;
    }

    private String normalize(String s) {
        return s == null ? "" : s.trim();
    }

    private void validateBatch(ComponentType ct, String batchNumber) {

        // si batchNumber vide, ça reste obligatoire (selon ton code)
        if (batchNumber == null || batchNumber.trim().isEmpty()) {
            throw new ApiException("batchNumber is required");
        }

        String prefix = ct.getBatchPrefix() == null ? "" : ct.getBatchPrefix().trim();
        Integer digits = ct.getBatchDigits();

        // ✅ OPTIONNEL: pas de config => pas de validation
        if (digits == null || digits <= 0) {
            return; // <-- IMPORTANT : on ne bloque pas
        }

        // ✅ si digits configuré, on applique la validation
        if (!batchNumber.startsWith(prefix)) {
            throw new ApiException("Invalid batchNumber: must start with '" + prefix + "'");
        }

        String rest = batchNumber.substring(prefix.length());

        if (rest.length() != digits) {
            throw new ApiException("Invalid batchNumber: must have " + digits + " digits after prefix");
        }

        if (!rest.chars().allMatch(Character::isDigit)) {
            throw new ApiException("Invalid batchNumber: must contain only digits after prefix");
        }
    }

    private void validateSerial(ComponentType ct, String serialNumber) {

        if (serialNumber == null || serialNumber.trim().isEmpty()) {
            throw new ApiException("serialNumber is required");
        }

        String prefix = ct.getSerialPrefix() == null ? "" : ct.getSerialPrefix().trim();
        Integer digits = ct.getSerialDigits();

        // ✅ OPTIONNEL: pas de config => pas de validation
        if (digits == null || digits <= 0) {
            return; // <-- IMPORTANT : on ne bloque pas
        }

        if (!serialNumber.startsWith(prefix)) {
            throw new ApiException("Invalid serialNumber: must start with '" + prefix + "'");
        }

        String rest = serialNumber.substring(prefix.length());

        if (rest.length() != digits) {
            throw new ApiException("Invalid serialNumber: must have " + digits + " digits after prefix");
        }

        if (!rest.chars().allMatch(Character::isDigit)) {
            throw new ApiException("Invalid serialNumber: must contain only digits after prefix");
        }
    }
}
