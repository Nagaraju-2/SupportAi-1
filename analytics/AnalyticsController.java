
package com.tms.demo.analytics;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/analytics")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(
	    name = "Analytics",
	    description = "Admin APIs for system analytics and reporting"
	)
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    @Operation(
    	    summary = "Get analytics overview",
    	    description = "Returns ticket counts, priorities, SLA status and feedback statistics"
    	)
    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> getOverview() {

        return ResponseEntity.ok(
                analyticsService.getOverview()
        );
    }

@GetMapping("/ticket-trends")
public ResponseEntity<?> getTicketTrends(
        @RequestParam(defaultValue = "daily") String period) {

    return ResponseEntity.ok(
            analyticsService.getTicketTrends(period)
    );
}

@GetMapping("/resolution-stats")
public ResponseEntity<Map<String, Object>> getResolutionStats() {

    return ResponseEntity.ok(
            analyticsService.getResolutionStats()
    );
}

@GetMapping("/agent-workload")
public ResponseEntity<List<Map<String, Object>>> getAgentWorkload() {

    return ResponseEntity.ok(
            analyticsService.getAgentWorkload()
    );
}

@GetMapping("/sla-compliance")
public ResponseEntity<Map<String, Object>> getSlaCompliance() {

    return ResponseEntity.ok(
            analyticsService.getSlaCompliance()
    );
}

@GetMapping("/feedback-reports")
public ResponseEntity<Map<String, Object>> getFeedbackReports() {

    return ResponseEntity.ok(
            analyticsService.getFeedbackReports()
    );
}

}
