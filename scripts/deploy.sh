#!/usr/bin/env bash
# Starts one version from the folder this script is in, next to docker-compose.yaml.
# Puts the previous version back when the new one doesn't become healthy.
# usage: deploy.sh <image tag> <port>
set -euo pipefail

tag=$1
port=$2
cd "$(dirname "$0")"

start() {
	# compose reads .env by itself, so a manual `docker compose up` starts the same version
	printf 'TAG=%s\nPORT=%s\n' "$1" "$port" >.env
	docker compose up -d --wait --wait-timeout 60
}

previous=""
if [ -f .env ]; then
	previous=$(sed -n 's/^TAG=//p' .env)
fi

if ! start "$tag"; then
	docker compose logs --tail=50
	echo "::error::$tag did not become healthy"
	if [ -n "$previous" ]; then
		echo "Back to $previous"
		start "$previous"
	fi
	exit 1
fi

# the label keeps images of other projects on this server out of it
docker image prune -af --filter "label=org.opencontainers.image.source=https://github.com/dotsem/dotminos"
