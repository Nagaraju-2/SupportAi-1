
package com.tms.demo.analytics;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final JdbcTemplate jdbcTemplate;

    public Map<String, Object> getOverview() {

        Map<String, Object> response = new LinkedHashMap<>();

        Integer totalTickets = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM tickets",
                Integer.class
        );

        List<Map<String, Object>> statusCounts =
                jdbcTemplate.queryForList("""
                    SELECT status AS label, COUNT(*) AS total
                    FROM tickets
                    GROUP BY status
                    """);

        List<Map<String, Object>> priorityCounts =
                jdbcTemplate.queryForList("""
                    SELECT priority AS label, COUNT(*) AS total
                    FROM tickets
                    GROUP BY priority
                    """);

        List<Map<String, Object>> slaCounts =
                jdbcTemplate.queryForList("""
                    SELECT sla_status AS label, COUNT(*) AS total
                    FROM tickets
                    WHERE sla_status IS NOT NULL
                    GROUP BY sla_status
                    """);

        Map<String, Object> feedbackStats =
                jdbcTemplate.queryForMap("""
                    SELECT
                        COUNT(*) AS totalFeedback,
                        ROUND(AVG(rating), 2) AS averageRating,
                        MIN(rating) AS lowestRating,
                        MAX(rating) AS highestRating
                    FROM ticket_feedback
                    """);

        Map<String, Object> assignmentStats =
                jdbcTemplate.queryForMap("""
                    SELECT
                        COUNT(*) AS totalTickets,
                        SUM(CASE
                            WHEN assigned_agent_id IS NOT NULL THEN 1
                            ELSE 0
                        END) AS assignedTickets,
                        SUM(CASE
                            WHEN assigned_agent_id IS NULL THEN 1
                            ELSE 0
                        END) AS unassignedTickets
                    FROM tickets
                    """);

        response.put("totalTickets", totalTickets);
        response.put("statusCounts", statusCounts);
        response.put("priorityCounts", priorityCounts);
        response.put("slaCounts", slaCounts);
        response.put("feedbackStats", feedbackStats);
        response.put("assignmentStats", assignmentStats);

        return response;
    }

public List<Map<String, Object>> getTicketTrends(
        String period) {

    String dateFormat;

    switch (period.toLowerCase()) {
        case "daily" ->
            dateFormat = "%Y-%m-%d";

        case "weekly" ->
            dateFormat = "%x-W%v";

        case "monthly" ->
            dateFormat = "%Y-%m";

        default ->
            throw new IllegalArgumentException(
                    "Invalid period. Use daily, weekly or monthly."
            );
    }

    String sql = """
        SELECT
            DATE_FORMAT(created_at, ?) AS period,
            COUNT(*) AS totalTickets
        FROM tickets
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
        GROUP BY DATE_FORMAT(created_at, ?)
        ORDER BY period ASC
        """;

    return jdbcTemplate.queryForList(
            sql, dateFormat, dateFormat
    );
}

public Map<String, Object> getResolutionStats() {

    return jdbcTemplate.queryForMap("""
        SELECT
            COUNT(*) AS resolvedTickets,

            ROUND(
                AVG(TIMESTAMPDIFF(
                    SECOND, created_at, resolved_at
                )) / 60, 2
            ) AS averageResolutionMinutes,

            ROUND(
                MIN(TIMESTAMPDIFF(
                    SECOND, created_at, resolved_at
                )) / 60, 2
            ) AS fastestResolutionMinutes,

            ROUND(
                MAX(TIMESTAMPDIFF(
                    SECOND, created_at, resolved_at
                )) / 60, 2
            ) AS slowestResolutionMinutes

        FROM tickets
        WHERE status = 'RESOLVED'
        AND resolved_at IS NOT NULL
        """);
}

public List<Map<String, Object>> getAgentWorkload() {

    return jdbcTemplate.queryForList("""
        SELECT
            u.id AS agentId,
            u.name AS agentName,

            COUNT(t.id) AS totalAssignedTickets,

            SUM(CASE
                WHEN t.status = 'OPEN' THEN 1
                ELSE 0
            END) AS openTickets,

            SUM(CASE
                WHEN t.status = 'RESOLVED' THEN 1
                ELSE 0
            END) AS resolvedTickets,

            ROUND(
                AVG(
                    CASE
                        WHEN t.resolved_at IS NOT NULL
                        THEN TIMESTAMPDIFF(
                            MINUTE,
                            t.created_at,
                            t.resolved_at
                        )
                        ELSE NULL
                    END
                ), 2
            ) AS averageResolutionMinutes

        FROM users u
        LEFT JOIN tickets t
            ON t.assigned_agent_id = u.id

        GROUP BY u.id, u.name
        ORDER BY totalAssignedTickets DESC
        """);
}

public Map<String, Object> getSlaCompliance() {

    return jdbcTemplate.queryForMap("""
        SELECT
            COUNT(*) AS totalTickets,

            SUM(CASE
                WHEN sla_status = 'ON_TRACK' THEN 1
                ELSE 0
            END) AS onTrackTickets,

            SUM(CASE
                WHEN sla_status = 'WARNING' THEN 1
                ELSE 0
            END) AS warningTickets,

            SUM(CASE
                WHEN sla_status = 'BREACHED' THEN 1
                ELSE 0
            END) AS breachedTickets,

            ROUND(
                100.0 * SUM(CASE
                    WHEN sla_status = 'ON_TRACK' THEN 1
                    ELSE 0
                END) / NULLIF(COUNT(*), 0),
                2
            ) AS compliancePercentage

        FROM tickets
        WHERE sla_status IS NOT NULL
        """);
}

public Map<String, Object> getFeedbackReports() {

    Map<String, Object> response = new LinkedHashMap<>();

    Map<String, Object> summary = jdbcTemplate.queryForMap("""
        SELECT
            COUNT(*) AS totalFeedback,
            COALESCE(ROUND(AVG(rating), 2), 0) AS averageRating,
            COALESCE(MIN(rating), 0) AS lowestRating,
            COALESCE(MAX(rating), 0) AS highestRating
        FROM ticket_feedback
        """);

    List<Map<String, Object>> ratingDistribution =
            jdbcTemplate.queryForList("""
                SELECT
                    rating,
                    COUNT(*) AS total
                FROM ticket_feedback
                GROUP BY rating
                ORDER BY rating
                """);

    response.put("summary", summary);
    response.put("ratingDistribution", ratingDistribution);

    return response;
}

}
