#!/bin/sh
set -e
echo "Running database migrations..."
node packages/db/dist/migrate.js
echo "Starting API server..."
exec node apps/server/dist/index.js