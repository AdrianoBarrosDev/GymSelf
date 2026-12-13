FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY tsconfig.json ./
COPY src ./src

RUN npm run build && mkdir -p /app/data

EXPOSE 3001

CMD ["node", "dist/server.js"]
