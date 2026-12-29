package com.tms.demo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.security.SecurityRequirement;

@Configuration
public class OpenAPIConfig {

    @Bean
    public OpenAPI supportAIAPI() {

        return new OpenAPI()
                .info(new Info()
                        .title("SupportAI - Ticket Management System API")
                        .description("""
                                REST APIs for SupportAI.

                                Features:
                                - User authentication and Google OAuth
                                - Ticket management
                                - Ticket conversations
                                - FAQ management
                                - File attachments
                                - Notifications
                                - SLA management
                                - Customer feedback
                                - Audit logs
                                - Analytics and reporting
                                """)
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("SupportAI Development Team")))

                .components(new Components()
                        .addSecuritySchemes("bearerAuth",
                                new SecurityScheme()
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")))

                .addSecurityItem(
                        new SecurityRequirement()
                                .addList("bearerAuth"));
    }
}