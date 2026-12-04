package com.aoditers.audit.worksession;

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
@Table(name = "work_sessions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class WorkSession {
    @Id
    private UUID id;

    @Column(name = "user_sub", nullable = false, unique = true, length = 255)
    private String userSub;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static WorkSession start(String userSub, Instant now, Instant expiresAt) {
        WorkSession session = new WorkSession();
        session.id = UUID.randomUUID();
        session.userSub = userSub;
        session.startedAt = now;
        session.expiresAt = expiresAt;
        session.updatedAt = now;
        return session;
    }

    public void extend(int hours, Instant now) {
        Instant base = expiresAt.isAfter(now) ? expiresAt : now;
        expiresAt = base.plusSeconds(hours * 3600L);
        updatedAt = now;
    }
}
