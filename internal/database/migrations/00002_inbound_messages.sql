-- +goose Up
CREATE TABLE inbound_messages (
    id uuid PRIMARY KEY,
    envelope_sender text NOT NULL,
    envelope_recipient text NOT NULL,
    object_key text NOT NULL UNIQUE,
    size_bytes bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760),
    received_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE inbound_processing_jobs (
    message_id uuid PRIMARY KEY REFERENCES inbound_messages(id) ON DELETE RESTRICT,
    state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'processing', 'completed', 'failed')),
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5)
);

-- +goose Down
DROP TABLE inbound_processing_jobs;
DROP TABLE inbound_messages;
