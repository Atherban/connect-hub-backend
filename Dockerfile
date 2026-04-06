FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM node:20-alpine AS runner
ENV NODE_ENV=production
WORKDIR /app

RUN addgroup -S nodejs && adduser -S nodeuser -G nodejs

COPY --from=deps /app/node_modules ./node_modules
COPY --chown=nodeuser:nodejs . .

RUN mkdir -p uploads && chown -R nodeuser:nodejs /app

USER nodeuser

EXPOSE 3001

CMD ["node", "index.js"]
