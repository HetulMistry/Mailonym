-- name: GetInstanceMetadata :one
SELECT value FROM instance_metadata WHERE key = $1;
