FROM node:24-slim AS build
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

ARG API_URL=http://api:3000
ENV API_URL=$API_URL
RUN npm run build

FROM node:24-slim
WORKDIR /app
COPY --from=build /app/.output ./.output

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]
