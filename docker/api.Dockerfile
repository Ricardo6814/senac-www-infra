# syntax=docker/dockerfile:1
FROM node:22-alpine AS build
# Fontes, dependências de desenvolvimento e runtime intermediário ficam em memória.
RUN --mount=type=bind,source=.,target=/src,readonly \
    --mount=type=tmpfs,target=/build \
    --mount=type=tmpfs,target=/runtime \
    --mount=type=tmpfs,target=/root/.npm \
    --mount=type=secret,id=proxy_ca \
    cat /etc/ssl/cert.pem > /tmp/build-ca.pem && \
    if [ -f /run/secrets/proxy_ca ]; then cat /run/secrets/proxy_ca >> /tmp/build-ca.pem; export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; fi; \
    SSL_CERT_FILE=/tmp/build-ca.pem apk add --no-cache openssl ca-certificates && \
    cp -a /src/. /build/ && cd /build && \
    npm ci --workspace api --workspace backend --include-workspace-root --no-audit --no-fund && \
    npm run db:generate && npm run build -w backend && npm run build -w api && \
    npm prune --omit=dev --workspace api --workspace backend --include-workspace-root --no-audit --no-fund && \
    mkdir -p /runtime/app/api /runtime/app/backend /runtime/app/database && \
    cp package.json package-lock.json /runtime/app/ && cp -a node_modules /runtime/app/ && \
    cp api/package.json /runtime/app/api/ && cp -a api/dist /runtime/app/api/ && \
    cp backend/package.json /runtime/app/backend/ && cp -a backend/dist /runtime/app/backend/ && \
    cp -a database/prisma /runtime/app/database/ && \
    tar -C /runtime -czf /runtime.tar.gz app && rm -f /tmp/build-ca.pem
FROM node:22-alpine AS runtime
WORKDIR /app
# Uma camada de aplicação; evita copiar o filesystem inteiro do Node em snapshots vfs.
RUN --mount=type=bind,from=build,source=/runtime.tar.gz,target=/tmp/runtime.tar.gz,readonly \
    --mount=type=secret,id=proxy_ca \
    cat /etc/ssl/cert.pem > /tmp/build-ca.pem && \
    if [ -f /run/secrets/proxy_ca ]; then cat /run/secrets/proxy_ca >> /tmp/build-ca.pem; fi; \
    SSL_CERT_FILE=/tmp/build-ca.pem apk add --no-cache openssl ca-certificates && \
    tar -xzf /tmp/runtime.tar.gz -C / && chown -R node:node /app && rm -f /tmp/build-ca.pem
ENV NODE_ENV=production TZ=America/Sao_Paulo
USER node
EXPOSE 4000
CMD ["sh", "-c", "npm run db:migrate && node api/dist/api/src/server.js"]
