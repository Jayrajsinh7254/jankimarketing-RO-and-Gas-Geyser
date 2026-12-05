FROM node:22-slim

WORKDIR /app

# Install dependencies cleanly
COPY package.json ./
RUN npm install

# Copy application source
COPY . .

# Pass public Google Maps browser key at Vite build time if provided
ARG VITE_GOOGLE_MAPS_API_KEY=""
ENV VITE_GOOGLE_MAPS_API_KEY=${VITE_GOOGLE_MAPS_API_KEY}

# Build production frontend bundle into dist/
RUN npm run build

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]
