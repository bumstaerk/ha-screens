#!/bin/sh
# Runs at container start (nginx image's /docker-entrypoint.d): writes the
# runtime settings the app reads from /config.js.
set -eu

if [ -z "${HA_URL:-}" ]; then
  echo "ha-screens: HA_URL is not set; the standalone app won't connect (the HA panel still works)" >&2
fi

# Escape for a JSON string.
url=$(printf '%s' "${HA_URL:-}" | sed 's/\\/\\\\/g; s/"/\\"/g')
printf 'window.__HA_SCREENS__ = { "haUrl": "%s" };\n' "$url" > /usr/share/nginx/html/config.js
