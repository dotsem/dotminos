# build/ comes from `pnpm build` on the host, so Node and pnpm have one version everywhere
FROM nginxinc/nginx-unprivileged:1.31-alpine-slim
# links the GHCR package to the repo, and deploy.sh cleans up old images by it
LABEL org.opencontainers.image.source=https://github.com/dotsem/dotminos
# why: upstream rebuilds lag alpine security fixes
USER root
RUN apk upgrade --no-cache
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY build /usr/share/nginx/html
USER nginx
EXPOSE 8080
