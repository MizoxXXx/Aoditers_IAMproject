package com.aoditers.audit.worksession;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

class WorkSessionTest {
    @Test
    void extensionAddsHoursToFutureExpiry() {
        Instant now = Instant.parse("2026-11-08T10:00:00Z");
        WorkSession session = WorkSession.start("subject-1", now, now.plusSeconds(3600));

        session.extend(2, now);

        assertThat(session.getExpiresAt()).isEqualTo(now.plusSeconds(3 * 3600L));
    }

    @Test
    void extensionAfterExpiryStartsFromCurrentTime() {
        Instant started = Instant.parse("2026-11-08T08:00:00Z");
        Instant now = Instant.parse("2026-11-08T10:00:00Z");
        WorkSession session = WorkSession.start("subject-1", started, started.plusSeconds(3600));

        session.extend(1, now);

        assertThat(session.getExpiresAt()).isEqualTo(now.plusSeconds(3600));
    }

    @Test
    void requestCannotBeApprovedByItsRequester() {
        Instant now = Instant.parse("2026-11-08T10:00:00Z");
        WorkSessionExtensionRequest request =
                WorkSessionExtensionRequest.create("subject-1", "Auditor", 2, "Evidence review", now);

        assertThatIllegalArgumentException()
                .isThrownBy(() -> request.approve("subject-1", "Auditor", now));
    }

    @Test
    void requestCanOnlyBeReviewedOnce() {
        Instant now = Instant.parse("2026-11-08T10:00:00Z");
        WorkSessionExtensionRequest request =
                WorkSessionExtensionRequest.create("subject-1", "Auditor", 2, "Evidence review", now);
        request.approve("admin-sub", "Administrator", now);

        assertThatIllegalStateException()
                .isThrownBy(() -> request.reject("other-admin", "Administrator 2", now));
    }
}
