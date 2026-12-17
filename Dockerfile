# syntax=docker/dockerfile:1

# A aplicação não tem dependências de produção (só usa módulos nativos do Node),
# então a imagem final copia apenas o código.
FROM node:22-alpine
ARG APP_VERSION=dev
ENV NODE_ENV=production \
    PORT=3000 \
    APP_VERSION=${APP_VERSION}
WORKDIR /app

# Hardening: remove npm/yarn/corepack da imagem final (não são usados em produção
# e reduzem a superfície de ataque e as vulnerabilidades reportadas pelo scanner)
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx \
           /usr/local/bin/corepack /opt/yarn* /usr/local/bin/yarn /usr/local/bin/yarnpkg

COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node public ./public

# Boa prática de segurança: não rodar como root
USER node
EXPOSE 3000

# Health check usado pelo Docker/orquestrador (prática de SRE)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "src/server.js"]
