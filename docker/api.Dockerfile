# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
RUN --mount=type=secret,id=proxy_ca \
    cat /etc/ssl/cert.pem > /tmp/build-ca.pem && \
    if [ -f /run/secrets/proxy_ca ]; then cat /run/secrets/proxy_ca >> /tmp/build-ca.pem; fi; \
    SSL_CERT_FILE=/tmp/build-ca.pem apk add --no-cache openssl ca-certificates && rm -f /tmp/build-ca.pem
FROM base AS build
# Fontes e ferramentas intermediárias ficam em tmpfs, fora das camadas da imagem.
RUN --mount=type=bind,source=.,target=/src,readonly \
    --mount=type=tmpfs,target=/build \
    --mount=type=tmpfs,target=/root/.npm \
    --mount=type=secret,id=proxy_ca \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; fi; \
    cp -a /src/. /build/ && cd /build && \
    npm ci --workspace api --workspace backend --include-workspace-root --no-audit --no-fund && \
    npm run db:generate && npm run build -w backend && npm run build -w api && \
    npm prune --omit=dev --workspace api --workspace backend --include-workspace-root --no-audit --no-fund && \
    mkdir -p /app/api /app/backend /app/database && \
    cp package.json package-lock.json /app/ && cp -a node_modules /app/ && \
    cp api/package.json /app/api/ && cp -a api/dist /app/api/ && \
    cp backend/package.json /app/backend/ && cp -a backend/dist /app/backend/ && \
    cp -a database/prisma /app/database/ && chown -R 1000:1000 /app && \
    mkdir /rootfs && for dir in bin etc home lib media mnt opt sbin srv usr var; do if [ -e /$dir ]; then cp -a /$dir /rootfs/; fi; done && \
    mv /app /rootfs/app && mkdir -p /rootfs/tmp /rootfs/dev /rootfs/proc /rootfs/sys /rootfs/run && chmod 1777 /rootfs/tmp
# Uma única camada de filesystem evita cópias integrais de camadas em vfs.
FROM scratch AS runtime
ENV NODE_ENV=production TZ=America/Sao_Paulo PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
WORKDIR /app
USER 1000:1000
EXPOSE 4000
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["sh", "-c", "npm run db:migrate && node api/dist/api/src/server.js"]
COPY --from=build /rootfs /
