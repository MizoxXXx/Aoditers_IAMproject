package com.aoditers.audit.worksession;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface WorkSessionRepository extends JpaRepository<WorkSession, UUID> {
    Optional<WorkSession> findByUserSub(String userSub);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from WorkSession s where s.userSub = :userSub")
    Optional<WorkSession> findByUserSubForUpdate(@Param("userSub") String userSub);
}
