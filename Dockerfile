FROM node:lts-alpine as base

WORKDIR /home/notify-mq

COPY package*.json ./

RUN npm i

COPY . .

FROM base as production

RUN npm run build

