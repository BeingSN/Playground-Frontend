# Stage 1: Build the React app
FROM node:18-alpine AS builder

# Set the working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package.json package-lock.json ./
RUN npm install --legacy-peer-deps

# Copy the rest of the project files
COPY . .

# Pass build arguments to the React build process
ARG REACT_APP_FIREBASE_API_KEY
ARG REACT_APP_FIREBASE_AUTH_DOMAIN
ARG REACT_APP_FIREBASE_PROJECT_ID
ARG REACT_APP_FIREBASE_STORAGE_BUCKET
ARG REACT_APP_FIREBASE_MESSAGING_SENDER_ID
ARG REACT_APP_API_ENDPOINT
ARG REACT_APP_SPLITPDF_API_ENDPOINT
# ARG REACT_APP_API_PARSER_AUTOMATION_ENDPOINT


ENV REACT_APP_FIREBASE_API_KEY=$REACT_APP_FIREBASE_API_KEY
ENV REACT_APP_FIREBASE_AUTH_DOMAIN=$REACT_APP_FIREBASE_AUTH_DOMAIN
ENV REACT_APP_FIREBASE_PROJECT_ID=$REACT_APP_FIREBASE_PROJECT_ID
ENV REACT_APP_FIREBASE_STORAGE_BUCKET=$REACT_APP_FIREBASE_STORAGE_BUCKET
ENV REACT_APP_FIREBASE_MESSAGING_SENDER_ID=$REACT_APP_FIREBASE_MESSAGING_SENDER_ID
ENV REACT_APP_API_ENDPOINT=$REACT_APP_API_ENDPOINT
ENV REACT_APP_SPLITPDF_API_ENDPOINT=$REACT_APP_SPLITPDF_API_ENDPOINT
# ENV REACT_APP_API_PARSER_AUTOMATION_ENDPOINT=$REACT_APP_API_PARSER_AUTOMATION_ENDPOINT


# Build the React app
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine

# Copy built files from the builder stage
COPY --from=builder /app/build /usr/share/nginx/html

# Copy the Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy entrypoint and env-to-config scripts
COPY entrypoint.sh /entrypoint.sh
COPY env-to-config.sh /env-to-config.sh

# Ensure the scripts have execution permissions
RUN chmod +x /entrypoint.sh /env-to-config.sh

# Set the entrypoint
ENTRYPOINT ["/entrypoint.sh"]

# Expose the port Nginx will run on
EXPOSE 80

# Default command to run Nginx
CMD ["nginx", "-g", "daemon off;"]
