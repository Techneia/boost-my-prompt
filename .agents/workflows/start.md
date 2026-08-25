---
description: Start or resume an Antigravity working session with persistent memory and state recovery.
---

# Workflow: /start

Este flujo de trabajo inicializa o recupera el contexto completo del proyecto **Boost my prompT** leyendo los archivos del sistema de memoria persistente en `.memory/`.

## Pasos de Ejecución

### 1. Detección de Fecha y Estado de Sesión
- Obtener la fecha actual en formato `YYYY-MM-DD`.
- Comprobar si existe el archivo `.memory/sessions/YYYY-MM-DD.md`.

---

### 2. Clasificación de Escenario

#### 🟢 Escenario A: Nuevo Día (No existe archivo de sesión para hoy)
1. **Lectura de Archivos Base**:
   - `.memory/operating_rules.md` (Reglas de operación y límites)
   - `.memory/MEMORY.md` (Estado activo actual del proyecto, < 3KB)
   - `.memory/CONFIG_TECHNIQUE.md` (Stack, arquitectura y proveedores)
   - `.memory/NOTES_TECHNIQUES.md` (Lecciones aprendidas, trampas de SPA y selectores)
   - `.memory/USER.md` (Preferencias de usuario: pnpm-only, etc.)
   - `.memory/ARBORESCENCE.md` (Estructura de archivos)
2. **Lectura de la Última Sesión Cerrada**:
   - Buscar el archivo más reciente en `.memory/sessions/` con marcador de cierre `🔒`.
3. **Creación de la Sesión de Hoy**:
   - Crear `.memory/sessions/YYYY-MM-DD.md` con la plantilla de sesión y el encabezado `## RECAP`.
   - Registrar la entrada inicial: `- HHhMM : Nueva sesión iniciada`.
4. **Resumen y Bienvenida**:
   - Presentar un resumen ejecutivo del estado del proyecto, tareas pendientes y preguntar al usuario cuál es el objetivo de la sesión.

---

#### 🟡 Escenario B: Reanudación Mid-Session (Existe archivo con marcador ⏸️)
1. **Lectura de Archivos Base + Sesión de Hoy**:
   - Leer los archivos base y `.memory/sessions/YYYY-MM-DD.md`.
2. **Actualizar RECAP**:
   - Eliminar el marcador `⏸️` del estado activo.
   - Agregar entrada: `- HHhMM : Sesión reanudada tras pausa`.
3. **Resumen de Continuidad**:
   - Indicar exactamente en qué punto nos quedamos y qué acción toca ejecutar.

---

#### 🔴 Escenario C: Recuperación tras Caída/Crash (Existe archivo sin marcador ⏸️ ni 🔒)
1. **Lectura de Archivos Base + Sesión de Hoy**.
2. **Inspección de Cambios Recientes**:
   - Ejecutar `git status` y `git diff` o revisar archivos modificados recientemente en el espacio de trabajo.
3. **Registrar Recuperación con ⚠️**:
   - Agregar entrada en el `## RECAP`: `- HHhMM : Recuperación automática tras interrupción/crash ⚠️`.
4. **Verificación con el Usuario**:
   - Explicar al usuario el último estado registrado y confirmar si procedemos desde allí.

---

## Marcadores de Sesión

| Marcador | Significado | Uso |
| :--- | :--- | :--- |
| `⏸️` | Pausa de contexto (mid-session) | Cuando se refresca contexto a mitad del día |
| `🔒` | Sesión cerrada | Al finalizar la jornada o cerrar el objetivo |
| *(sin marcador)* | Interrupción / Crash | Detectado automáticamente si no hubo cierre |
