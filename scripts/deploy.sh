#!/usr/bin/env bash
# Starts one image with the docker-compose.yaml of this repo and waits until it is healthy.
# When it isn't, the last healthy image comes back and the script fails.
# usage: PORT=2000 deploy.sh <image> <state dir>
set -euo pipefail

image=$1
state=$2
compose=$(dirname "$0")/../docker-compose.yaml

mkdir -p "$state"
exec 9>"$state/lock"
flock 9

start() {
	IMAGE=$1 docker compose -f "$compose" up -d --wait --wait-timeout 60
}

if ! start "$image"; then
	IMAGE=$image docker compose -f "$compose" logs --tail=50
	echo "::error::$image did not become healthy"
	if [ -f "$state/healthy" ]; then
		previous=$(<"$state/healthy")
		echo "Back to $previous"
		start "$previous"
	fi
	exit 1
fi

# only written now, so an interrupted deploy never becomes the version to go back to
echo "$image" >"$state/healthy"

# the label keeps images of other projects on this server out of it
docker image prune -af --filter "label=org.opencontainers.image.source=https://github.com/dotsem/dotminos"
