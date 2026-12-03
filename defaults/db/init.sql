CREATE TABLE IF NOT EXISTS nmq_in_app_notifications
(
    id         BIGINT UNSIGNED PRIMARY KEY,
    service    VARCHAR(255),
    type       VARCHAR(255),
    payload    VARCHAR(255),
    url        TEXT,
    target_id  VARCHAR(255),
    created_at DATETIME,
    updated_at DATETIME NULL,
    read_at    DATETIME NULL,

    INDEX idx_service_target_created (service, target_id, created_at)
);

CREATE TABLE IF NOT EXISTS nmq_notifications
(
    id         BIGINT UNSIGNED PRIMARY KEY,
    channel    VARCHAR(32),
    service    VARCHAR(255),
    type       VARCHAR(255),
    payload    VARCHAR(255),
    metadata   JSON            NULL,
    in_app_id  BIGINT UNSIGNED NULL,
    created_at DATETIME,
    sent_at    DATETIME        NULL,

    FOREIGN KEY (in_app_id) REFERENCES nmq_in_app_notifications (id)
)