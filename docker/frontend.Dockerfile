# syntax=docker/dockerfile:1
FROM node:22-alpine AS build
# Compila em tmpfs para não persistir dependências e fontes em camadas intermediárias.
RUN --mount=type=bind,source=.,target=/src,readonly \
    --mount=type=tmpfs,target=/build \
    --mount=type=tmpfs,target=/root/.npm \
    --mount=type=secret,id=proxy_ca \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; fi; \
    cp -a /src/. /build/ && cd /build && \
    npm ci --workspace frontend --include-workspace-root=false --ignore-scripts --no-audit --no-fund && \
    npm run build -w frontend && \
    mkdir -p /out/etc/nginx/conf.d /out/usr/share/nginx/html && \
    cp -a frontend/dist/. /out/usr/share/nginx/html/ && \
    cp docker/nginx.conf /out/etc/nginx/conf.d/default.conf && cp docker/nginx-https.conf /out/etc/nginx/https-server.conf && \
    cp docker/security-headers.conf docker/cache-policy.conf /out/etc/nginx/
FROM nginxinc/nginx-unprivileged:1.28-alpine
COPY --chown=101:101 --from=build /out /
EXPOSE 8080
