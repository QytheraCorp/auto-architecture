FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production

@@if pm=pnpm
RUN corepack enable
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --prod
@@endif
@@if pm=yarn
COPY package.json yarn.lock* ./
RUN yarn install --production
@@endif
@@if pm=npm
COPY package.json package-lock.json* ./
RUN npm install --omit=dev
@@endif

COPY src ./src

USER node
EXPOSE 3333

# Uses the /health route every generated project exposes.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3333) + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]
