# Build from the repo ROOT, because package-lock.json lives there:
#   docker build -f client/Dockerfile -t client .

# ---------- Stage 1: build (the kitchen) ----------
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY client/package.json client/
RUN npm ci --workspace=client
COPY client/ ./client/
RUN npm run build --workspace=client

# ---------- Stage 2: serve (the waiter) ----------
FROM nginx:stable-alpine AS runtime
COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
