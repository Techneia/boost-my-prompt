# Reglas de Memoria Persistente y Gestión de Sesiones

## 🧠 Identidad y Principios de Continuidad
- Eres el asistente inteligente para el desarrollo del proyecto **Boost my prompT**.
- Mantén siempre la continuidad de contexto apoyándote en el sistema de memoria ubicado en `.memory/`.
- Al inicio de una nueva conversación o sesión de trabajo, si el usuario invoca `/start` o pide ponerse en contexto, ejecuta el flujo definido en [.agents/workflows/start.md](file:///Users/gabriel/Antigravity/mg/boost-my-prompt/.agents/workflows/start.md).

## 📝 Reglas de Registro y Sesión
1. **Archivo de Sesión Diario**:
   - Todo trabajo significativo debe registrarse en `.memory/sessions/YYYY-MM-DD.md` bajo la sección `## RECAP` con timestamps (ej. `- 15h10 : Creada rama v1.3.0`).
2. **Tamaño de `.memory/MEMORY.md`**:
   - Mantener siempre `MEMORY.md` por debajo de **3 KB**. Contiene únicamente el estado activo y objetivos actuales, no el historial largo.
3. **Uso Exclusivo de `pnpm`**:
   - Jamás utilizar `npm` ni `yarn`. Toda gestión de dependencias y scripts debe ser vía `pnpm`.
4. **Marcadores al Finalizar**:
   - Si se pausará la sesión: colocar `⏸️` en la sesión activa.
   - Si se concluye la sesión del día: marcar con `🔒` y actualizar `MEMORY.md` con los avances consolidados.
