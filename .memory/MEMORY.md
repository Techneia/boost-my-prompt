# Memoria Activa del Proyecto (Estado Actual)

> **Regla de oro:** Este archivo debe mantenerse siempre por debajo de 3 KB.

## Estado General
- **Proyecto:** Boost my prompT (Extensión de Chrome Manifest V3)
- **Versión Activa:** `v1.3.0`
- **Rama Git:** `v1.3.0`
- **Gestor de Paquetes:** `pnpm` (Estrictamente configurado en `package.json` y `.npmrc`)

## Objetivos del Sprint / Versión Actual (v1.3.0)
- [x] Crear rama `v1.3.0`.
- [x] Blindar el proyecto para uso exclusivo de `pnpm` (eliminar dependencias y bloqueos hacia `npm`/`yarn`).
- [x] Implementar el sistema de memoria persistente para Antigravity (`/start` workflow, sesiones, reglas y estructura `.memory/`).
- [ ] Próximos pasos definidos por el usuario.

## Servicios y Proveedores de IA Configurados
- OpenAI (`gpt-4o`, `gpt-4o-mini`, etc.)
- Google Gemini (`gemini-1.5-pro`, `gemini-1.5-flash`, etc.)
- Anthropic Claude (`claude-3-5-sonnet`, etc.)
- Inception Labs (Modelos Mercury)
- OpenRouter (Multi-modelo)
- Ollama (Local en `http://localhost:11434` y servidores remotos)
- Compresor local de tokens (*T9Caveman* / Dense Spanish) sin consumo de API.
