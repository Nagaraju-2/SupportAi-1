
CREATE TABLE ticket_feedback (
    id BIGINT NOT NULL AUTO_INCREMENT,
    ticket_id BIGINT NOT NULL,
    customer_id BIGINT NOT NULL,
    rating INT NOT NULL,
    comment TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT fk_feedback_ticket
        FOREIGN KEY (ticket_id) REFERENCES tickets(id),

    CONSTRAINT fk_feedback_customer
        FOREIGN KEY (customer_id) REFERENCES users(id),

    CONSTRAINT uk_feedback_ticket
        UNIQUE (ticket_id),

    CONSTRAINT chk_feedback_rating
        CHECK (rating BETWEEN 1 AND 5)
);
