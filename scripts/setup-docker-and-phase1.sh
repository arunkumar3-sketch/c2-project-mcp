#!/usr/bin/env bash
# One-time host setup: Docker + Postgres (pgvector) + Phase 1 ingest/search.
# Run from your terminal (sudo password may be required once):
#   cd secure-knowledge-assistant && npm run setup:docker
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

docker_cmd() {
  if docker info >/dev/null 2>&1; then
    echo "docker"
    return 0
  fi
  if sudo docker info >/dev/null 2>&1; then
    echo "sudo docker"
    return 0
  fi
  return 1
}

if ! command -v docker >/dev/null 2>&1; then
  echo "==> Installing Docker (requires sudo)..."
  if command -v snap >/dev/null 2>&1; then
    sudo snap install docker
    sudo snap start docker
  else
    sudo apt-get update
    sudo apt-get install -y docker.io docker-compose-v2
    sudo systemctl enable --now docker
  fi
  sudo usermod -aG docker "${USER}" 2>/dev/null || true
  echo ""
  echo "Docker installed. If later commands fail with permission denied, run:"
  echo "  newgrp docker"
  echo "  npm run setup:docker"
  echo ""
fi

if ! DC=$(docker_cmd); then
  echo "Docker daemon not reachable."
  echo "Try:  sudo snap start docker"
  echo "Then:  npm run setup:docker"
  exit 1
fi

echo "==> Using: $DC"

# Default host port 5433 so we don't clash with system Postgres on 5432
export POSTGRES_HOST_PORT="${POSTGRES_HOST_PORT:-5433}"
export DATABASE_URL="postgresql://ska:ska_dev_password@localhost:${POSTGRES_HOST_PORT}/secure_ka"

if [[ -f .env ]] && grep -q 'localhost:5432/secure_ka' .env; then
  echo "==> Updating .env DATABASE_URL to use host port ${POSTGRES_HOST_PORT} (Docker)"
  sed -i.bak "s|localhost:5432/secure_ka|localhost:${POSTGRES_HOST_PORT}/secure_ka|" .env
fi

echo "==> Starting Postgres (pgvector) on host port ${POSTGRES_HOST_PORT}..."
$DC compose up -d postgres

echo "==> Waiting for Postgres..."
for _ in $(seq 1 30); do
  if $DC compose exec -T postgres pg_isready -U ska -d secure_ka >/dev/null 2>&1; then
  echo "Postgres ready."
    break
  fi
  sleep 2
done

if ! $DC compose exec -T postgres pg_isready -U ska -d secure_ka >/dev/null 2>&1; then
  echo "Postgres did not become ready in time."
  $DC compose logs postgres | tail -20
  exit 1
fi

echo "==> npm install..."
npm install

echo "==> Migrate database..."
npm run db:migrate

echo "==> Seed teams and API keys..."
npm run db:seed

echo "==> Phase 1 ingest and tests..."
echo "    DATABASE_URL=${DATABASE_URL}"
npm run ingest
npm run search:smoke
npm test

echo ""
echo "Done. API: http://localhost:4000/health  Web: http://localhost:3100"
echo "Optional (avoid sudo docker next time):  newgrp docker"