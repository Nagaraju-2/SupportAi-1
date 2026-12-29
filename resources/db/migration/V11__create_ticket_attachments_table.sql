
CREATE TABLE ticket_attachments (
    id BIGINT NOT NULL AUTO_INCREMENT,

    ticket_id BIGINT NOT NULL,
    uploaded_by BIGINT NOT NULL,

    original_file_name VARCHAR(255) NOT NULL,
    stored_file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    file_path VARCHAR(1000) NOT NULL,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT fk_attachment_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES tickets(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_attachment_user
        FOREIGN KEY (uploaded_by)
        REFERENCES users(id),

    INDEX idx_attachment_ticket (ticket_id),
    INDEX idx_attachment_user (uploaded_by)
);
