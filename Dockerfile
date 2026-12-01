# ==========================================
# Estágio 1: Build (Compilação do TypeScript)
# ==========================================
FROM node:26-alpine AS builder

# O motor do Prisma depende do OpenSSL, ausente na imagem Alpine
RUN apk add --no-cache openssl

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .

# Gera o Prisma Client antes da compilação, para o tsc conhecer os tipos dos models
RUN npx prisma generate
RUN npm run build

# ==========================================
# Estágio 2: Runner (Ambiente de Execução)
# ==========================================
FROM node:26-alpine AS runner

RUN apk add --no-cache openssl

WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY package*.json ./
# Schema e migrations, necessários para o generate e o migrate deploy
COPY prisma ./prisma

RUN npm ci --omit=dev && npx prisma generate

COPY --from=builder /usr/src/app/dist ./dist

# Executa a aplicação sem privilégios de root
USER node

EXPOSE 3333

# Aplica as migrations pendentes e sobe a API (local, Docker Compose e Render)
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main/server.js"]