# Configuración Técnica del Proyecto

## 1. Stack Tecnológico
- **Formato:** Extensión para navegadores Chromium (Google Chrome, Brave, Edge).
- **Manifest:** Manifest V3 (`manifest.json`).
- **Lenguajes:** Vanilla JavaScript (ES6+), HTML5, CSS3.
- **Gestor de Paquetes:** `pnpm` (Corepack y Node.js `>=18.0.0`).
- **Almacenamiento Local:** `chrome.storage.local` para persistir configuración, claves de proveedores y reglas de sitios.

## 2. Componentes Principales
- **Service Worker (`background.js`)**:
  - Recibe mensajes `boostPrompt` y `compressPrompt` enviados por el content script.
  - Orquesta las llamadas HTTP REST a las APIs de OpenAI, Google Gemini, Anthropic, Inception Labs, OpenRouter y Ollama.
  - Ejecuta la lógica local de compresión de tokens (*T9Caveman*).
- **Content Script (`content.js` + `content.css`)**:
  - Inyecta la Varita Mágica (`🪄`) y el botón de tijeras (`✂️`) junto al botón de envío de los chats.
  - Selector interactivo (*Picker Mode*) para mapear selectores en cualquier web arbitraria.
  - Animación de anillo de progreso SVG dinámico basado en curvas exponenciales para esperas largas en LLMs locales.
- **Popup UI (`popup.html` / `popup.js` / `popup.css`)**:
  - Interfaz de dos pantallas (Dashboard principal y Configuración avanzada).
  - Datalist nativo para autocompletado y búsqueda de modelos.
  - Botón de refresco para consultar modelos disponibles vía API de Ollama/OpenRouter/OpenAI.

## 3. Seguridad y Políticas de Red
- **Host Permissions**: Dominios de chat permitidos y endpoints de API específicos.
- **Declarative Net Request**: Configurado en `rules.json` para enrutamiento y optimización de peticiones.
- **Política de Claves**: BYOK (Bring Your Own Key). Las claves nunca salen del navegador excepto hacia los endpoints oficiales de cada proveedor.
