# syntax=docker/dockerfile:1
FROM --platform=$BUILDPLATFORM oven/bun:1.4.5 AS bun
FROM --platform=$BUILDPLATFORM rust:1.100-bookworm AS rust
RUN rustup target add wasm32-unknown-unknown
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /src/web
COPY web/package.json web/inbox.rs ./
RUN mkdir -p src/workspace && bun run wasm

FROM --platform=$BUILDPLATFORM node:24.24.0-bookworm-slim AS frontend
WORKDIR /src
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
COPY package.json bun.lock bunfig.toml ./
COPY web/package.json web/package.json
RUN bun install --frozen-lockfile
COPY web web
COPY --from=rust /src/web/src/workspace/inbox.wasm web/src/workspace/inbox.wasm
ARG MAILONYM_SITE_URL
RUN bun run --cwd web bundle

FROM --platform=$BUILDPLATFORM golang:1.27.5-bookworm AS backend
ARG TARGETOS
ARG TARGETARCH
ARG VERSION=dev
ARG COMMIT
ARG BUILD_DATE
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=frontend /src/web/dist web/dist
RUN CGO_ENABLED=0 GOOS="${TARGETOS:-linux}" GOARCH="${TARGETARCH}" go build -trimpath -tags embed_web \
    -ldflags "-X github.com/HetulMistry/Mailonym/internal/version.Release=${VERSION} -X github.com/HetulMistry/Mailonym/internal/version.Commit=${COMMIT} -X github.com/HetulMistry/Mailonym/internal/version.Date=${BUILD_DATE}" \
    -o /mailonym ./cmd/mailonym

RUN install -d -m 0700 /var/lib/mailonym/mail

FROM scratch
COPY --from=backend /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=backend --chown=10001:10001 /var/lib/mailonym/ /var/lib/mailonym/
COPY --from=backend /mailonym /usr/local/bin/mailonym
ENV MAILONYM_SERVER_HOST=0.0.0.0 MAILONYM_STORAGE_PATH=/var/lib/mailonym/mail
VOLUME ["/var/lib/mailonym/mail"]
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/mailonym"]
CMD ["serve"]
