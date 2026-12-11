# Build from the repo ROOT, because package-lock.json lives there:
#   docker build -f backend/Dockerfile -t backend .

# ---------- Stage 1: shopping (production packages only) ----------
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY client/package.json client/
RUN npm ci --omit=dev --workspace=backend && npm cache clean --force

# ---------- Stage 2: the plate ----------
FROM node:26-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps --chown=node:node /app ./
COPY --chown=node:node backend/ ./backend/
WORKDIR /app/backend
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "index.ts"]
