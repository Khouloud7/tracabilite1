package tn.sage.store.specs;

import org.springframework.data.jpa.domain.Specification;
import tn.sage.store.entities.TraceabilityLog;
import tn.sage.store.entities.enums.TraceEventType;

import java.time.Instant;

public class TraceabilityLogSpecs {

    public static Specification<TraceabilityLog> actorId(Long actorId) {
        return (root, q, cb) -> cb.equal(root.get("actor").get("id"), actorId);
    }

    public static Specification<TraceabilityLog> eventType(TraceEventType type) {
        return (root, q, cb) -> cb.equal(root.get("eventType"), type);
    }

    public static Specification<TraceabilityLog> partLike(String partNumber) {
        return (root, q, cb) -> cb.like(
                cb.lower(root.get("partNumber")),
                "%" + partNumber.trim().toLowerCase() + "%"
        );
    }

    public static Specification<TraceabilityLog> batchLike(String batchSage) {
        return (root, q, cb) -> cb.like(
                cb.lower(root.get("batchSage")),
                "%" + batchSage.trim().toLowerCase() + "%"
        );
    }

    public static Specification<TraceabilityLog> serialLike(String serialNumber) {
        return (root, q, cb) -> cb.like(
                cb.lower(root.get("serialNumber")),
                "%" + serialNumber.trim().toLowerCase() + "%"
        );
    }

    public static Specification<TraceabilityLog> createdAfter(Instant from) {
        return (root, q, cb) -> cb.greaterThanOrEqualTo(root.get("createdAt"), from);
    }

    public static Specification<TraceabilityLog> createdBefore(Instant to) {
        return (root, q, cb) -> cb.lessThanOrEqualTo(root.get("createdAt"), to);
    }
}
