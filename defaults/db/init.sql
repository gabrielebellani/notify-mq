CREATE TABLE IF NOT EXISTS nmq_in_app_notifications
(
    uuid       BINARY(16) PRIMARY KEY,
    service    VARCHAR(255),
    type       VARCHAR(255),
    payload    JSON NULL,
    links      JSON NULL,
    target_id  VARCHAR(255),
    created_at DATETIME DEFAULT NOW(),
    updated_at DATETIME NULL ON UPDATE NOW(),
    read_at    DATETIME NULL,

    INDEX idx_service_target_created (service, target_id, created_at)
);

CREATE TABLE IF NOT EXISTS nmq_notification_log
(
    uuid         BINARY(16) PRIMARY KEY,
    channel      VARCHAR(32),
    service      VARCHAR(255),
    type         VARCHAR(255),
    payload      TEXT,
    metadata     JSON       NULL,
    in_app_uuid  BINARY(16) NULL,
    created_at   DATETIME,
    sent_at      DATETIME   NULL,
    failed_at    DATETIME   NULL,
    failure      TEXT       NULL,
    attempt      INT UNSIGNED DEFAULT 0,
    next_attempt DATETIME   NULL,

    FOREIGN KEY (in_app_uuid) REFERENCES nmq_in_app_notifications (uuid)
)