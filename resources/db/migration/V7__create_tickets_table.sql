
CREATE TABLE tickets (
    id BIGINT NOT NULL AUTO_INCREMENT,

    ticket_number VARCHAR(30) NOT NULL UNIQUE,

    subject VARCHAR(200) NOT NULL,

    description TEXT NOT NULL,

    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',

    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',

    customer_id BIGINT NOT NULL,

    category_id BIGINT NOT NULL,

    assigned_agent_id BIGINT NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    resolved_at DATETIME(6) NULL,

    PRIMARY KEY (id),

    CONSTRAINT fk_tickets_customer
        FOREIGN KEY (customer_id) REFERENCES users(id),

    CONSTRAINT fk_tickets_category
        FOREIGN KEY (category_id) REFERENCES ticket_categories(id),

    CONSTRAINT fk_tickets_agent
        FOREIGN KEY (assigned_agent_id) REFERENCES users(id),

    INDEX idx_tickets_customer (customer_id),

    INDEX idx_tickets_category (category_id),

    INDEX idx_tickets_agent (assigned_agent_id),

    INDEX idx_tickets_status (status),

    INDEX idx_tickets_priority (priority)

);
