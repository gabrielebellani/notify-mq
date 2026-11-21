FROM node:lts-alpine AS build

WORKDIR /home/notify-mq

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

RUN npx biome ci

RUN npm run build

FROM node:lts-alpine

WORKDIR /home/notify-mq

ENV NODE_ENV=production

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

COPY --from=build /home/notify-mq/dist ./dist

EXPOSE 8538

USER node

CMD ["npm", "run", "start"]

