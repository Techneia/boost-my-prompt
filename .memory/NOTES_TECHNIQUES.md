# Notas Técnicas, Lecciones Aprendidas y Gotchas

## 1. Trampas del DOM en SPAs (ChatGPT, Claude, Gemini, etc.)
- **Editores Enriquecidos (ContentEditable)**:
  - Cambiar directamente `element.value` o `element.innerText` no dispara los eventos de estado en frameworks como React o editores basados en ProseMirror/Lexical/Quill.
  - **Solución implementada:** Usar `document.execCommand('delete')` y `document.execCommand('insertText', false, text)` o disparar eventos sintéticos `InputEvent` tras enfocar el campo.
- **Re-renderizados y Destrucción de Botones**:
  - Al cambiar de chat o interactuar con el historial, las SPAs destruyen y recrean el árbol del DOM.
  - **Solución implementada:** `MutationObserver` con un debounce de 250ms y un escáner de visibilidad (`getVisibleElement`) para detectar cuál es el área de texto activa visible.
- **Múltiples Campos de Texto Ocultos**:
  - Plataformas como ChatGPT mantienen en el DOM formularios ocultos de chats anteriores. Hay que validar siempre `offsetWidth > 0 && offsetHeight > 0`.

## 2. Comunicación y Concurrencia en Chrome Extensions
- **Race Condition en Picker Mode**:
  - Al abrir el picker desde el popup, si se cierra el popup (`window.close()`) antes de recibir respuesta del content script, el mensaje puede perderse.
  - **Solución:** Esperar la confirmación `{ started: true }` mediante `sendResponse` antes de invocar el cierre de la ventana del popup.
- **Storage Observer TypeError**:
  - El listener `chrome.storage.onChanged` puede arrojar `TypeError` si un cambio borra una clave y `changes[key].newValue` es `undefined`. Verificar siempre la existencia de `newValue`.

## 3. Lógica de Compresión de Tokens (*T9Caveman*)
- Debe ejecutarse estrictamente en este orden:
  1. Normalización NFD para eliminar acentos sin romper caracteres especiales.
  2. Reemplazo de frases compuestas (`por favor`, `inteligencia artificial`, `base de datos`).
  3. Tokenización preservando separadores mediante expresiones regulares de captura `split(/([a-zA-Z]+)/)`.
  4. Filtrado de stopwords y mapeo de abreviaturas.
  5. Compactación de espacios múltiples.

## 4. Política de Seguridad de Contenido (CSP en Manifest V3)
- **Prohibición de Scripts Inline**: Manifest V3 prohíbe terminantemente etiquetas `<script>` inline o manejadores `onclick` en páginas de la extensión (`about.html`, `popup.html`).
- **Solución:** Todo código JavaScript debe residir en archivos `.js` externos (ej. `about.js`, `popup.js`) enlazados mediante `<script src="..."></script>`.

