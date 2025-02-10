# Use Node.js image
FROM node:16-alpine

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package.json package-lock.json ./

# Install dependencies, bypassing peer dependency conflicts
RUN npm install --legacy-peer-deps

# Copy the app source
COPY . .

# Expose port and start the app
EXPOSE 3000
CMD ["npm", "start"]
