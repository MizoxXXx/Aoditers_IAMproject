package com.aoditers.audit.auth;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class AuthController {
    @GetMapping("/api/v1/auth/login")
    public String login() {
        return "redirect:/oauth2/authorization/keycloak";
    }
}
