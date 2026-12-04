package com.aoditers.audit.missions;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "mission_members", uniqueConstraints = {
        @UniqueConstraint(name = "uq_mission_member", columnNames = {"mission_id", "user_sub"})
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MissionMember {
    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mission_id", nullable = false)
    private Mission mission;

    @Column(name = "user_sub", nullable = false, length = 255)
    private String userSub;

    @Column(name = "added_by_sub", nullable = false, length = 255)
    private String addedBySub;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public static MissionMember assign(Mission mission, String userSub, String addedBySub) {
        MissionMember member = new MissionMember();
        member.id = UUID.randomUUID();
        member.mission = mission;
        member.userSub = userSub;
        member.addedBySub = addedBySub;
        member.createdAt = Instant.now();
        return member;
    }
}
