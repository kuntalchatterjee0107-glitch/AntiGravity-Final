# Use Node.js base image
FROM node:18-slim AS builder

WORKDIR /app

# Copy package configurations
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install dependencies
RUN npm install
RUN npm install --prefix backend
RUN npm install --prefix frontend

# Copy source code
COPY . .

# Build the frontend
RUN npm run build --prefix frontend

# Use a clean, smaller runtime image
FROM node:18-slim
WORKDIR /app

# Copy production backend dependencies and files
COPY --from=builder /app/backend ./backend
COPY --from=builder /app/frontend/dist ./frontend/dist

EXPOSE 8080
ENV NODE_ENV=production
WORKDIR /app/backend

CMD ["npm", "start"]
