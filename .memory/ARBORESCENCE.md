# Arborescencia y Mapa de Archivos del Proyecto

```
boost-my-prompt/
├── .agents/
│   ├── rules/
│   │   └── persistent_memory.md       # Reglas de sesión y memoria para Antigravity
│   └── workflows/
│       └── start.md                   # Flujo /start (Inicio, reanudación y crash recovery)
├── .memory/
│   ├── GEMINI.md                      # Identidad y comportamiento del agente
│   ├── operating_rules.md             # Reglas anti-crash y límites de contexto
│   ├── MEMORY.md                      # Estado activo del proyecto (< 3 KB)
│   ├── CONFIG_TECHNIQUE.md            # Stack tecnológico y arquitectura
│   ├── NOTES_TECHNIQUES.md            # Lecciones aprendidas, trampas del DOM y SPA
│   ├── USER.md                        # Preferencias del usuario (pnpm-only, etc.)
│   ├── ARBORESCENCE.md                # Este mapa de archivos
│   └── sessions/
│       └── 2026-08-25.md              # Registro cronológico diario con RECAP
├── icons/                             # Iconos de la extensión (16, 32, 48, 128px)
├── .gitignore                         # Archivos ignorados por Git
├── .npmrc                             # Políticas estrictas de pnpm y motores
├── about.html                         # Página "About Us" informativa
├── about.js                           # Script para about.html (cumplimiento CSP)
├── background.js                      # Service Worker MV3 (APIs IA + Compresión)
├── compression_logic_instructions.md  # Especificación del algoritmo de compresión
├── content.css                        # Estilos para Varita, Tijeras, Selector y Toasts
├── content.js                         # Inyección DOM, observer, picker y comunicación
├── default_system_prompt.md           # Prompt de sistema por defecto para enriquecer
├── manifest.json                      # Configuración de Chrome Extension Manifest V3
├── package.json                       # Configuración pnpm, scripts y engines
├── popup.css                          # Estilos de la ventana de configuración
├── popup.html                         # Interfaz del popup (2 pantallas)
├── popup.js                           # Lógica del popup y peticiones de modelos
├── README.md                          # Documentación del proyecto
└── rules.json                         # Reglas de Declarative Net Request
```
