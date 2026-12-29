
CREATE TABLE sla_policies (

    id BIGINT NOT NULL AUTO_INCREMENT,

    priority VARCHAR(20) NOT NULL UNIQUE,

    first_response_minutes INT NOT NULL,

    resolution_minutes INT NOT NULL,

    warning_before_minutes INT NOT NULL DEFAULT 30,

    active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id)
);

ALTER TABLE tickets
ADD COLUMN first_response_due_at DATETIME NULL,
ADD COLUMN resolution_due_at DATETIME NULL,
ADD COLUMN first_responded_at DATETIME NULL,
ADD COLUMN sla_status VARCHAR(20) NOT NULL DEFAULT 'ON_TRACK';

INSERT INTO sla_policies
(priority, first_response_minutes, resolution_minutes, warning_before_minutes)
VALUES
('LOW', 480, 2880, 60),
('MEDIUM', 240, 1440, 30),
('HIGH', 60, 480, 15),
('URGENT', 15, 120, 5);
