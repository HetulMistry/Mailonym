-- +goose Up
CREATE TABLE instance_metadata (
    key text PRIMARY KEY,
    value text NOT NULL
);
INSERT INTO instance_metadata (key, value) VALUES ('schema_revision', '1');

-- +goose Down
DROP TABLE instance_metadata;
