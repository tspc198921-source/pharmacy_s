# Builds the Lovable-generated Vite/React app and serves it with nginx.
FROM node:22-alpine AS build
WORKDIR /app
# Match the npm that writes package-lock.json locally (npm 10's ci misreads npm 12 lockfiles)
RUN npm install -g npm@12.0.2
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
