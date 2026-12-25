FROM node:20-alpine

WORKDIR /app

# Install git only if required by transitive WhatsApp dependencies
RUN apk add --no-cache ca-certificates

COPY package.json ./
RUN npm install --omit=dev

COPY server.js ./

# Mount a Railway persistent volume at /data so WhatsApp auth survives restarts
ENV PORT=8080
ENV WHATSAPP_AUTH_DIR=/data/auth
RUN mkdir -p /data/auth

EXPOSE 8080

CMD ["node", "server.js"]
