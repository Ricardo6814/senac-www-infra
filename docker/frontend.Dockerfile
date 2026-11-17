# syntax=docker/dockerfile:1
FROM node:22-alpine AS build
WORKDIR /app
COPY . .
RUN --mount=type=secret,id=proxy_ca --mount=type=tmpfs,target=/root/.npm \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; fi; \
    npm ci --workspace frontend --include-workspace-root=false --ignore-scripts --no-audit --no-fund && npm run build -w frontend && npm cache clean --force
FROM nginxinc/nginx-unprivileged:1.28-alpine
COPY --chown=101:101 --chmod=644 docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=101:101 --chmod=644 docker/nginx-https.conf /etc/nginx/https-server.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 8080
