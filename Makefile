# Skróty do pracy z projektem. Wszystko instaluje się w katalogu projektu (.venv, node_modules).
#   make test    – przygotowuje środowisko (tylko gdy trzeba) i uruchamia wszystkie testy równolegle
#   make start   – lokalny serwer; wypisuje adres do kliknięcia (http://127.0.0.1:8000/)
#   make clean   – usuwa .venv i node_modules

UV_RUN := uv run --locked --env-file uv.env
NODE_STAMP := node_modules/.kgp-setup
PY_STAMP := .venv/.kgp-setup

.PHONY: test test-static test-backend test-app setup start clean

# Trzy zestawy testów są niezależne, więc idą jednocześnie.
test: setup
	@$(MAKE) --no-print-directory -j3 test-static test-backend test-app
	@echo "Wszystkie testy przeszły."

test-static: $(NODE_STAMP)
	@node tests/static-check.js

test-backend: $(NODE_STAMP)
	@node tests/backend.test.js

test-app: $(PY_STAMP)
	@$(UV_RUN) python tests/test_app.py

setup: $(NODE_STAMP) $(PY_STAMP)

# Instalacja powtarza się tylko wtedy, gdy zmienią się pliki z zależnościami.
$(NODE_STAMP): package.json package-lock.json
	npm ci
	@touch $@

$(PY_STAMP): pyproject.toml uv.lock uv.env
	uv sync --locked
	$(UV_RUN) playwright install chromium
	@touch $@

# Inny port: make start PORT=8080
PORT ?= 8000

start: $(PY_STAMP)
	@echo ""
	@echo "  Aplikacja działa pod adresem:  http://127.0.0.1:$(PORT)/"
	@echo "  (uwaga: łączy się z prawdziwym serwerem ekipy; zatrzymanie: Ctrl+C)"
	@echo ""
	@uv run --locked python -m http.server $(PORT) --bind 127.0.0.1

clean:
	rm -rf .venv node_modules
