FROM node:24-alpine

WORKDIR /app

COPY backend/package*.json ./

RUN npm ci --omit=dev

COPY backend/server.js ./

ENV INSTANCE_ID=unknown

EXPOSE 8080

CMD ["node", "server.js"]
