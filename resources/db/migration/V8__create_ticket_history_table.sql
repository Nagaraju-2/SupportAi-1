CREATE TABLE ticket_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    ticket_id BIGINT NOT NULL,

    changed_by_user_id BIGINT NOT NULL,

    action VARCHAR(50) NOT NULL,

    old_value VARCHAR(255),

    new_value VARCHAR(255),

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_ticket_history_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES tickets(id),

    CONSTRAINT fk_ticket_history_user
        FOREIGN KEY (changed_by_user_id)
        REFERENCES users(id)
);

CREATE INDEX idx_ticket_history_ticket_id
ON ticket_history(ticket_id);