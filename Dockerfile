FROM mcr.microsoft.com/playwright:v1.49.1-noble

WORKDIR /workspace

COPY package.json package-lock.json* ./
RUN npm ci || npm install

COPY . .

ENV CI=true
CMD ["npx", "playwright", "test"]
