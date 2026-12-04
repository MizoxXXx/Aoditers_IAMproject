package com.aoditers.audit.missions;

import com.aoditers.audit.audittrail.AuditEvent;
import com.aoditers.audit.audittrail.AuditEventRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class MissionService {
    private final MissionRepository missionRepository;
    private final MissionMemberRepository memberRepository;
    private final AuditEventRepository auditEventRepository;

    public MissionService(
            MissionRepository missionRepository,
            MissionMemberRepository memberRepository,
            AuditEventRepository auditEventRepository) {
        this.missionRepository = missionRepository;
        this.memberRepository = memberRepository;
        this.auditEventRepository = auditEventRepository;
    }

    @Transactional(readOnly = true)
    public List<Mission> list(String userSub, boolean administrator) {
        return administrator
                ? missionRepository.findAll()
                : missionRepository.findAccessibleTo(userSub);
    }

    @Transactional(readOnly = true)
    public Mission get(UUID id, String userSub, boolean administrator) {
        Mission mission = missionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!administrator && !missionRepository.userCanAccess(id, userSub)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return mission;
    }

    @Transactional
    public Mission create(CreateMissionRequest request, String creatorSub) {
        if (missionRepository.findByMissionCode(request.missionCode()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mission code already exists.");
        }
        Mission mission = missionRepository.save(Mission.draft(
                request.missionCode().trim(),
                request.targetOrganization().trim(),
                request.sector().trim(),
                request.framework().trim(),
                request.scope().trim(),
                creatorSub));
        auditEventRepository.save(AuditEvent.of(creatorSub, "MISSION_CREATED", "mission", mission.getId().toString()));
        return mission;
    }

    @Transactional
    public void assign(UUID missionId, String userSub, String actorSub, boolean administrator) {
        Mission mission = get(missionId, actorSub, administrator);
        if (memberRepository.existsByMissionIdAndUserSub(missionId, userSub)) return;
        memberRepository.save(MissionMember.assign(mission, userSub, actorSub));
        auditEventRepository.save(AuditEvent.of(actorSub, "MISSION_MEMBER_ASSIGNED", "mission", missionId.toString()));
    }

    @Transactional
    public Mission changeStatus(UUID missionId, String status, String actorSub, boolean administrator) {
        Mission mission = get(missionId, actorSub, administrator);
        if (!administrator && !mission.getCreatedBySub().equals(actorSub)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        mission.setStatus(status);
        mission.setUpdatedAt(Instant.now());
        auditEventRepository.save(AuditEvent.of(actorSub, "MISSION_STATUS_CHANGED", "mission", missionId.toString()));
        return mission;
    }

    public record CreateMissionRequest(
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 80) String missionCode,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 255) String targetOrganization,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 120) String sector,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 160) String framework,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 10000) String scope) {}

    public record MissionResponse(
            UUID id, String missionCode, String targetOrganization, String sector,
            String framework, String status, String scope, String createdBySub,
            Instant createdAt, Instant updatedAt) {
        public static MissionResponse from(Mission mission) {
            return new MissionResponse(mission.getId(), mission.getMissionCode(),
                    mission.getTargetOrganization(), mission.getSector(), mission.getFramework(),
                    mission.getStatus(), mission.getScope(), mission.getCreatedBySub(),
                    mission.getCreatedAt(), mission.getUpdatedAt());
        }
    }
}
