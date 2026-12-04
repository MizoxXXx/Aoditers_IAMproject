package com.aoditers.audit.missions;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface MissionMemberRepository extends JpaRepository<MissionMember, UUID> {
    boolean existsByMissionIdAndUserSub(UUID missionId, String userSub);
}
