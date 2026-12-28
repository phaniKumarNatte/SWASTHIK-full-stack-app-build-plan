# One image runs the API (default) and the worker (`node dist/worker.js`).
# The `migrate` target carries the migration tool, which the runtime image does not need.
FROM node:24-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS build
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM dependencies AS migrate
ENV NODE_ENV=production
COPY .sequelizerc ./
COPY src/database ./src/database
USER node
CMD ["sh", "-c", "npx sequelize-cli db:migrate && npx sequelize-cli db:seed:all"]

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER node
EXPOSE 4000
CMD ["node", "dist/server.js"]
