FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
RUN npm install --global pnpm@10.33.2
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && chown -R node:node .next
USER node
ENV NODE_ENV=production
EXPOSE 3000
CMD ["pnpm", "start"]
