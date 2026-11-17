# syntax=docker/dockerfile:1
FROM alpine:3.22
RUN --mount=type=secret,id=proxy_ca \
    cat /etc/ssl/cert.pem > /tmp/build-ca.pem && \
    if [ -f /run/secrets/proxy_ca ]; then cat /run/secrets/proxy_ca >> /tmp/build-ca.pem; fi; \
    SSL_CERT_FILE=/tmp/build-ca.pem apk add --no-cache postgresql17-client ca-certificates tzdata openssl python3 util-linux-misc && rm -f /tmp/build-ca.pem
COPY --chmod=755 docker/backup.sh /usr/local/bin/senac-backup
COPY --chmod=755 docker/backup-agent.py /usr/local/bin/senac-backup-agent.py
ENTRYPOINT ["python3", "/usr/local/bin/senac-backup-agent.py"]
