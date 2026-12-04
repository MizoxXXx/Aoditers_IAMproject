package com.aoditers.audit.missions;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MissionRepository extends JpaRepository<Mission, UUID> {
    @Query("""
            select distinct m from Mission m
            where m.createdBySub = :userSub
               or m.id in (select mm.mission.id from MissionMember mm where mm.userSub = :userSub)
            order by m.createdAt desc
            """)
    List<Mission> findAccessibleTo(@Param("userSub") String userSub);

    @Query("""
            select case when count(m) > 0 then true else false end
            from Mission m
            where m.id = :missionId and (
                m.createdBySub = :userSub
                or m.id in (select mm.mission.id from MissionMember mm where mm.userSub = :userSub)
            )
            """)
    boolean userCanAccess(@Param("missionId") UUID missionId, @Param("userSub") String userSub);

    Optional<Mission> findByMissionCode(String missionCode);
}
