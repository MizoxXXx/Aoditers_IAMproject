package com.aoditers.audit.audittrail;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "audit_events")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AuditEvent {
    @Id
    private UUID id;

    @Column(name = "actor_sub", nullable = false, length = 255)
    private String actorSub;

    @Column(nullable = false, length = 120)
    private String action;

    @Column(name = "resource_type", nullable = false, length = 120)
    private String resourceType;

    @Column(name = "resource_id", nullable = false, length = 255)
    private String resourceId;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    public static AuditEvent of(String actorSub, String action, String resourceType, String resourceId) {
        AuditEvent event = new AuditEvent();
        event.id = UUID.randomUUID();
        event.actorSub = actorSub;
        event.action = action;
        event.resourceType = resourceType;
        event.resourceId = resourceId;
        event.occurredAt = Instant.now();
        return event;
    }
}
