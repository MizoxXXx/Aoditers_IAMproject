package com.aoditers.audit.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "app")
public record AppProperties(String frontendOrigin, WorkSession workSession) {
    public record WorkSession(Duration duration) {
    }
}
