FROM node:20-alpine

ENV NODE_ENV=production \
    PORT=3010

WORKDIR /app

COPY package.json ./
COPY src ./src
COPY public ./public
COPY examples ./examples

USER node

EXPOSE 3010

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/materials').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
