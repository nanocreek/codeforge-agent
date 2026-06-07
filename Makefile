# CodeForge — Development commands

.PHONY: build run stop test lint shell clean deploy-local

# Build production Docker image
build:
	docker build -t codeforge-agent:latest .

# Run locally with auto-generated password
run:
	@echo "Starting CodeForge locally..."
	@SETUP_PASSWORD=$${SETUP_PASSWORD:-$$(openssl rand -hex 24)} \
		LLM_API_KEY=$${LLM_API_KEY:-} \
		docker-compose up --build

# Stop running container
stop:
	docker-compose down

# Run tests
test:
	npm test

# Run linter
lint:
	npm run lint

# Open shell in running container
shell:
	docker-compose exec codeforge /bin/bash

# View logs
logs:
	docker-compose logs -f

# Clean up containers, images, and volumes
clean:
	docker-compose down -v --rmi local
	docker system prune -f

# Deploy with docker-compose
deploy-local:
	docker-compose up --build -d

# Generate a secure setup password
generate-password:
	@openssl rand -hex 24
