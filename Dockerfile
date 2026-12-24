# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# Jyotishyam — multi-stage image: build the Vite bundle, then run the Express
# server with plain `node server.ts` (Node ≥22.18 runs TypeScript natively).
#   docker build -t jyotishyam .
#   docker run -p 3000:3000 -v jyotishyam-data:/app/data jyotishyam
# ---------------------------------------------------------------------------

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
# కంటైనర్ లోపల సేవ తప్పనిసరిగా 0.0.0.0 పై వినాలి; లేకపోతే పోర్ట్ మ్యాపింగ్ పనిచేయదు.
# (బేర్-మెటల్ dev/prod డిఫాల్ట్ 127.0.0.1 పైనే ఉంటుంది.)
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    JYOTHISHYA_DATA_DIR=/app/data
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
# server.ts imports engines from src/ at runtime (type-stripped ESM).
COPY --from=build /app/dist ./dist
COPY --from=build /app/server.ts ./server.ts
COPY --from=build /app/src ./src
COPY --from=build /app/public ./public
# Visitor profile store — mount a volume here for persistence.
RUN mkdir -p /app/data && chown -R node:node /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "server.ts"]
