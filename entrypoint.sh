#!/bin/sh

# Generate runtime config.js for React
/env-to-config.sh

# Replace environment variables in the Nginx config
envsubst '${BACKEND_HOST} ${BACKEND_PORT}' < /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf

# Start Nginx
exec "$@"
