package com.aoditers.audit.missions;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "missions")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Mission {
    @Id
    private UUID id;

    @Column(name = "mission_code", nullable = false, unique = true, length = 80)
    private String missionCode;

    @Column(name = "target_organization", nullable = false, length = 255)
    private String targetOrganization;

    @Column(nullable = false, length = 120)
    private String sector;

    @Column(nullable = false, length = 160)
    private String framework;

    @Column(nullable = false, length = 32)
    private String status;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String scope;

    @Column(name = "created_by_sub", nullable = false, length = 255)
    private String createdBySub;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static Mission draft(
            String missionCode, String targetOrganization, String sector,
            String framework, String scope, String createdBySub) {
        Mission mission = new Mission();
        mission.id = UUID.randomUUID();
        mission.missionCode = missionCode;
        mission.targetOrganization = targetOrganization;
        mission.sector = sector;
        mission.framework = framework;
        mission.scope = scope;
        mission.status = "DRAFT";
        mission.createdBySub = createdBySub;
        mission.createdAt = Instant.now();
        mission.updatedAt = mission.createdAt;
        return mission;
    }
}
