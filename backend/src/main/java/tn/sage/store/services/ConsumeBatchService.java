package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.ConsumeBatchItemRequest;
import tn.sage.store.dtos.requests.ConsumeBatchRequest;
import tn.sage.store.dtos.responses.*;
import tn.sage.store.entities.*;
import tn.sage.store.entities.enums.ComponentClass;
import tn.sage.store.entities.enums.StockStatus;
import tn.sage.store.entities.enums.TraceEventType;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ConsumeBatchService {

    private final StockItemRepository stockRepo;
    private final UserRepository userRepo;
    private final ComponentTypeService componentTypeService;

    private final TraceabilityService traceService;
    private final TraceabilityLogRepository traceRepo;

    private final StbGeneratorService stbGenerator;
    private final BatchConsumptionRepository bcRepo;
    private final BatchConsumptionLineRepository bclRepo;

    @Transactional
    public ConsumeBatchResponse consumeBatch(String actorMatricule, ConsumeBatchRequest req) {

        User actor = userRepo.findByMatricule(actorMatricule)
                .orElseThrow(() -> new ApiException("Utilisateur introuvable"));

        if (req.items() == null || req.items().isEmpty()) {
            throw new ApiException("items are required");
        }

        // ✅ sécurité: éviter doublons (même PN+BN+SN dans la même requête)
        Set<String> seenKeys = new HashSet<>();

        record ConsumedLine(
                StockItem stock,
                TraceabilityLog log,
                ComponentType ct,
                String noteSent
        ) {}

        List<ConsumedLine> consumed = new ArrayList<>();

        for (ConsumeBatchItemRequest it : req.items()) {

            String pn = (it.partNumber() == null ? "" : it.partNumber().trim());
            String bn = (it.batchSage() == null ? "" : it.batchSage().trim());
            String sn = (it.serialNumber() == null ? "" : it.serialNumber().trim());

            if (pn.isEmpty()) throw new ApiException("partNumber is required");
            if (bn.isEmpty()) throw new ApiException("batchSage is required");
            if (sn.isEmpty()) throw new ApiException("serialNumber is required");
            if (!Double.isFinite(it.qty()) || it.qty() <= 0) throw new ApiException("qty must be > 0");

            String key = pn + "|" + bn + "|" + sn;
            if (!seenKeys.add(key)) {
                throw new ApiException("Duplicate item in batch request: " + key);
            }

            StockItem item = stockRepo
                    .findByPartNumberAndSerialNumberAndBatch_BatchSageAndStatus(pn, sn, bn, StockStatus.AVAILABLE)
                    .orElseThrow(() -> new ApiException(
                            "Item not found / already consumed for (PN,BN,SN)=(" + pn + "," + bn + "," + sn + ")"
                    ));

            double current = item.getRemainingQty();
            double qty = it.qty();

            if (qty > current) throw new ApiException("qty cannot be greater than remainingQty (" + current + ")");

            double newRest = current - qty;

            item.setRemainingQty(newRest);
            item.setStatus(newRest == 0 ? StockStatus.CONSUMED : StockStatus.AVAILABLE);
            item.setUpdatedBy(actor);
            item.setUpdatedAt(Instant.now());

            StockItem saved = stockRepo.save(item);

            // ✅ Source de vérité: ComponentType
            ComponentType ct = componentTypeService.getOrThrow(pn);
            String project = buildProjectDisplay(ct);

            String note = (it.note() == null || it.note().isBlank()) ? null : it.note().trim();

            // ✅ trace log (consommation)
            traceService.log(
                    TraceEventType.CONSUME_CUTTING,
                    saved.getPartNumber(),
                    saved.getBatch().getBatchSage(),
                    saved.getSerialNumber(),
                    -qty,
                    saved.getRemainingQty(),
                    actor,
                    project,
                    note
            );

            // ✅ CORRECTION CRITIQUE:
            // On récupère le dernier log de type CONSUME_CUTTING uniquement (sinon NonUniqueResultException)
            TraceabilityLog log = traceRepo
                    .findFirstByPartNumberAndBatchSageAndSerialNumberAndEventTypeOrderByCreatedAtDesc(
                            saved.getPartNumber(),
                            saved.getBatch().getBatchSage(),
                            saved.getSerialNumber(),
                            TraceEventType.CONSUME_CUTTING
                    )
                    .orElseThrow(() -> new ApiException("Consume trace log not found after consumption"));

            consumed.add(new ConsumedLine(saved, log, ct, note));
        }

        // ✅ group par ComponentType partNumber (une page PDF par CT)
        Map<String, List<ConsumedLine>> byCt = consumed.stream()
                .collect(Collectors.groupingBy(x -> x.ct().getPartNumber(), LinkedHashMap::new, Collectors.toList()));

        LocalDate date = (req.consumptionDate() != null) ? req.consumptionDate() : LocalDate.now();
        Instant now = Instant.now();

        List<ConsumeBatchGroupResponse> batches = new ArrayList<>();

        for (var e : byCt.entrySet()) {
            String ctPartNumber = e.getKey();
            List<ConsumedLine> lines = e.getValue();

            ComponentType ct = lines.get(0).ct();

            // ✅ si ton ComponentType a un champ enum ComponentClass, remplace par ct.getType() direct
            String componentTypeCode = resolveComponentTypeCode(ct);
            String project = buildProjectDisplay(ct);

            String stbCode = stbGenerator.next(date);
            String dayCode = stbGenerator.dayCode(date);

            // ⚠️ si tu veux seq réel du compteur (pas juste les 3 derniers chars), garde ça:
            int seq = Integer.parseInt(stbCode.substring(stbCode.length() - 3)); // "STB2401-001" => 001

            BatchConsumption bc = BatchConsumption.builder()
                    .stbCode(stbCode)
                    .dayCode(dayCode)
                    .seq(seq)
                    .componentTypePartNumber(ctPartNumber)
                    .componentTypeCode(componentTypeCode)
                    .project(project)
                    .createdAt(now)
                    .createdBy(actor)
                    .build();

            bc = bcRepo.save(bc);

            List<ConsumeBatchLineResponse> respLines = new ArrayList<>();

            for (ConsumedLine l : lines) {

                BatchConsumptionLine bcl = BatchConsumptionLine.builder()
                        .batchConsumption(bc)
                        .stockItem(l.stock())
                        .traceLog(l.log())
                        .partNumber(l.stock().getPartNumber())
                        .batchSage(l.stock().getBatch().getBatchSage())
                        .serialNumber(l.stock().getSerialNumber())
                        .qtyConsumed(Math.abs(l.log().getDeltaQty()))
                        .remainingAfter(l.log().getRemainingQty())
                        .build();

                bclRepo.save(bcl);

                respLines.add(new ConsumeBatchLineResponse(
                        l.log().getId(),
                        l.stock().getId(),
                        l.stock().getPartNumber(),
                        l.stock().getBatch().getBatchSage(),
                        l.stock().getSerialNumber(),
                        Math.abs(l.log().getDeltaQty()),
                        l.log().getRemainingQty(),
                        l.noteSent()
                ));
            }

            batches.add(new ConsumeBatchGroupResponse(
                    stbCode,
                    ctPartNumber,
                    componentTypeCode,
                    project,
                    actor.getFullName() + " (" + actor.getMatricule() + ")",
                    now,
                    respLines
            ));
        }

        return new ConsumeBatchResponse(batches);
    }

    // ---- helpers ----
    private String buildProjectDisplay(ComponentType ct) {
        if (ct == null) return null;

        Project p = ct.getProject();
        if (p == null) return null;

        String code = p.getCode() == null ? "" : p.getCode().trim();
        String name = p.getName() == null ? "" : p.getName().trim();

        if (!code.isEmpty() && !name.isEmpty()) return code + " — " + name;
        if (!code.isEmpty()) return code;
        if (!name.isEmpty()) return name;
        return null;
    }

    /**
     * ✅ CORRECTION: on vise ComponentClass (CC/SC/FF)
     * Idéal: remplacer par un accès direct : ct.getType() si ton entity a `private ComponentClass type;`
     */
    private String resolveComponentTypeCode(ComponentType ct) {
        // Essaye direct enum
        try {
            var m = ct.getClass().getMethod("getType");
            Object v = m.invoke(ct);
            if (v instanceof ComponentClass cc) return cc.name();
            if (v != null) return String.valueOf(v).trim().toUpperCase();
        } catch (Exception ignore) { }

        // fallback (au cas où)
        String v = safeGet(ct, "getComponentClass");
        if (v == null || v.isBlank()) v = safeGet(ct, "getCode");
        return (v == null || v.isBlank()) ? "UNKNOWN" : v.trim().toUpperCase();
    }

    private String safeGet(Object obj, String getterName) {
        try {
            var m = obj.getClass().getMethod(getterName);
            Object val = m.invoke(obj);
            return val == null ? null : String.valueOf(val);
        } catch (Exception ignore) {
            return null;
        }
    }
}
