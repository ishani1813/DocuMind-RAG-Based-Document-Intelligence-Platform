.PHONY: help up down build logs shell-backend shell-db migrate test lint format clean

# Default
help:
	@echo ""
	@echo "  DocuMind — Development Commands"
	@echo "  ─────────────────────────────────────────────────────"
	@echo "  make up           Start all services (docker-compose)"
	@echo "  make up-prod      Start production stack"
	@echo "  make down         Stop all services"
	@echo "  make build        Rebuild all images"
	@echo "  make logs         Tail all logs"
	@echo "  make logs-api     Tail backend logs only"
	@echo "  make shell-api    Shell into backend container"
	@echo "  make shell-db     psql into Postgres"
	@echo "  make migrate      Run Alembic migrations"
	@echo "  make migrate-new  Create a new migration (MSG=description)"
	@echo "  make test         Run backend test suite"
	@echo "  make lint         Run linters"
	@echo "  make clean        Remove volumes and containers"
	@echo ""

# ── Dev ──────────────────────────────────────────────────────

up:
	docker-compose up

up-d:
	docker-compose up -d

up-prod:
	docker-compose -f docker-compose.prod.yml up -d

down:
	docker-compose down

build:
	docker-compose build --no-cache

logs:
	docker-compose logs -f

logs-api:
	docker-compose logs -f backend

logs-fe:
	docker-compose logs -f frontend

# ── Shells ────────────────────────────────────────────────────

shell-api:
	docker-compose exec backend bash

shell-db:
	docker-compose exec db psql -U $${POSTGRES_USER:-documind} -d $${POSTGRES_DB:-documind}

shell-chroma:
	docker-compose exec chromadb sh

# ── Database ──────────────────────────────────────────────────

migrate:
	docker-compose exec backend alembic upgrade head

migrate-new:
	docker-compose exec backend alembic revision --autogenerate -m "$(MSG)"

migrate-down:
	docker-compose exec backend alembic downgrade -1

# ── Testing ───────────────────────────────────────────────────

test:
	docker-compose exec backend pytest tests/ -v --cov=app --cov-report=term-missing

test-watch:
	docker-compose exec backend pytest tests/ -v --watch

# ── Code Quality ──────────────────────────────────────────────

lint:
	docker-compose exec backend ruff check app/
	docker-compose exec backend mypy app/ --ignore-missing-imports

format:
	docker-compose exec backend ruff format app/
	docker-compose exec backend isort app/

# ── Cleanup ───────────────────────────────────────────────────

clean:
	docker-compose down -v --remove-orphans
	docker system prune -f

clean-all: clean
	docker rmi documind_backend documind_frontend 2>/dev/null || true

# ── Local dev (no docker) ─────────────────────────────────────

dev-backend:
	cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

dev-frontend:
	cd frontend && npm run dev

install-backend:
	cd backend && pip install -r requirements.txt

install-frontend:
	cd frontend && npm install
