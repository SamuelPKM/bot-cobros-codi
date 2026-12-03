# Imagen de la web (Next.js) para la instalación en AWS (docs/deploy-aws.md).
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# El build solo necesita que API_URL exista; la de verdad llega al arrancar.
ARG API_URL=http://cobrale-api:3000
# Dirección pública de la web: la imagen al compartir, sitemap.xml y robots.txt se
# generan al construir con ella (ver src/shared/config/site-url.ts).
ARG SITE_URL=
RUN API_URL="$API_URL" SITE_URL="$SITE_URL" npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3001 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build /app/package.json /app/next.config.ts ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
# La landing de la página de inicio (public/landing.html) y demás archivos estáticos.
COPY --from=build /app/public ./public
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "node_modules/next/dist/bin/next", "start"]
