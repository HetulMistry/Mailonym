SHELL := /bin/sh
.PHONY: help setup bootstrap-locks dev dev-api dev-web build build-web build-api test test-go test-web test-integration test-e2e lint format typecheck generate generate-sql migrate-up migrate-status docker-build docker-up docker-down docker-logs doctor

SQLC := go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.30.0
export MAILONYM_CONFIG ?= configs/development.yaml
export MAILONYM_DEV_DB_PORT ?= 15432
export MAILONYM_DATABASE_URL ?= postgres://mailonym:development@127.0.0.1:$(or $(MAILONYM_DEV_DB_PORT),15432)/mailonym?sslmode=disable

help:
	@printf '%s\n' 'setup, bootstrap-locks, dev, dev-api, dev-web, build, test, test-integration, test-e2e, lint, format, typecheck, generate, migrate-up, migrate-status, doctor, docker-build, docker-up, docker-down, docker-logs'

bootstrap-locks:
	go mod tidy
	bun install --lockfile-only

setup:
	go mod download
	bun install --frozen-lockfile

dev: dev-web

dev-api:
	go run -buildvcs=false ./cmd/mailonym serve

dev-web:
	bun run dev

build: build-web build-api

build-web:
	bun run build

build-api: build-web
	mkdir -p bin
	go build -buildvcs=false -tags embed_web -o bin/mailonym ./cmd/mailonym

test: test-go test-web

test-go:
	go test ./...

test-web:
	bun run test

test-integration:
	@test -n "$$MAILONYM_TEST_DATABASE_URL" || { printf '%s\n' 'Set MAILONYM_TEST_DATABASE_URL to a disposable test database'; exit 1; }
	go test -tags integration -count=1 ./tests/integration

test-e2e:
	bun run test:e2e

lint:
	go vet ./...
	bun run lint

format:
	gofmt -w cmd internal web tests/integration
	bun run format

typecheck:
	bun run typecheck

generate: generate-sql

generate-sql:
	$(SQLC) generate

migrate-up:
	go run -buildvcs=false ./cmd/mailonym migrate up

migrate-status:
	go run -buildvcs=false ./cmd/mailonym migrate status

doctor:
	go run -buildvcs=false ./cmd/mailonym doctor

docker-build:
	docker compose build

docker-up:
	docker compose up -d --build

docker-down:
	docker compose down

docker-logs:
	docker compose logs -f
