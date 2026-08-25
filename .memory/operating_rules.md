# Reglas de Operación (Operating Rules)

## 1. Reglas Anti-Crash y Gestión de Contexto
- **Límite de Contexto Activo**: Mantener las sesiones enfocadas. Si una conversación se alarga demasiado, registrar un `RECAP` en la sesión diaria, añadir marcador `⏸️` y abrir una nueva sesión limpia.
- **Tamaño de Archivos de Memoria**:
  - `MEMORY.md` **SIEMPRE < 3 KB** (sólo estado actual, objetivos y bloqueos activos).
  - El historial cronológico pertenece exclusivamente a `.memory/sessions/YYYY-MM-DD.md`.
- **Salidas de Comandos Controladas**:
  - Limitar salidas extensas usando `head -n`, `tail -n` o flags específicas para no saturar la ventana de contexto.

## 2. Reglas de Trabajo y Desarrollo
- **Gestor de Paquetes**: `pnpm` exclusivamente.
- **Seguridad**:
  - No exponer API keys en código fuente ni subirlas a repositorios.
  - La extensión funciona bajo el modelo BYOK (Bring Your Own Key) donde las claves se almacenan en `chrome.storage.local`.
- **Manejo del DOM en Content Scripts**:
  - Emplear siempre `MutationObserver` con debounce para inserción de elementos en interfaces dinámicas (SPAs).
  - Usar `document.execCommand('insertText')` o `document.execCommand('delete')` para que editores enriquecidos (ProseMirror, Quill, Lexical) detecten los cambios de texto en ChatGPT/Claude.

## 3. Protocolo de Marcadores de Sesión
- `⏸️` : Colocado en el título o estado de la sesión activa cuando el usuario o el agente pausan para refrescar contexto.
- `🔒` : Colocado al final de la jornada de trabajo tras consolidar los avances en `MEMORY.md`.
- *(Sin marcador)* : Indica cierre abrupto / crash; el agente debe reconstruir el estado mediante `git status` y el último `RECAP`.
