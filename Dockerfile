FROM node:22-bookworm-slim AS frontend
WORKDIR /app
COPY frontend/ frontend/
RUN npm --prefix frontend/main-dashboard ci --include=dev \
    && npm --prefix frontend/admin-module ci --include=dev \
    && npm --prefix frontend/student-module ci --include=dev
RUN npm --prefix frontend/main-dashboard run build \
    && npm --prefix frontend/admin-module run build \
    && npm --prefix frontend/student-module run build

FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY backend/ backend/
RUN npm --prefix backend ci --omit=dev \
    && npm --prefix backend/admin-module ci --omit=dev \
    && npm --prefix backend/student-module ci --omit=dev
COPY --from=frontend /app/frontend/main-dashboard/build frontend/main-dashboard/build/
COPY --from=frontend /app/frontend/admin-module/build frontend/admin-module/build/
COPY --from=frontend /app/frontend/student-module/build frontend/student-module/build/
USER node
EXPOSE 3000
CMD ["node", "backend/server.js"]
