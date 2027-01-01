FROM node:26-bookworm-slim AS web
WORKDIR /watani
COPY package*.json ./
RUN npm ci --no-audit
COPY . .
RUN npm run build

FROM node:26-bookworm-slim
WORKDIR /watani
ENV NODE_ENV=production HOST_IP=0.0.0.0 WATANI_DB=/storage/watani.sqlite
COPY package*.json ./
RUN npm ci --omit=dev --no-audit && mkdir /storage && chown node:node /storage
COPY server ./server
COPY src/casablanca.js src/geography.js ./src/
COPY data/places.json data/villages.json data/shapes.json ./data/
COPY civic.js workflow.js ./
COPY --from=web /watani/dist ./dist
USER node
EXPOSE 4200
CMD ["node","server/api.mjs"]
