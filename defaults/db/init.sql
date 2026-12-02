CREATE TABLE IF NOT EXISTS nmq_in_app_notifications
(
    id         BIGINT UNSIGNED PRIMARY KEY,
    service    VARCHAR(255),
    type       VARCHAR(255),
    payload    VARCHAR(255),
    url        TEXT,
    target_id  VARCHAR(255),
    created_at TIMESTAMP,
    updated_at TIMESTAMP NULL,
    read_at    TIMESTAMP NULL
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
    created_at TIMESTAMP,
    sent_at    TIMESTAMP       NULL,

    FOREIGN KEY (in_app_id) REFERENCES nmq_in_app_notifications (id)
)