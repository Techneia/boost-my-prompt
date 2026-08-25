let activeConfigs = [];
let isExtensionEnabled = true;

const DEFAULT_SITE_CONFIGS = {
    'chatgpt.com': [
        {
            inputSelector: '#prompt-textarea, div[contenteditable="true"]#prompt-textarea, textarea[data-id]',
            buttonContainerSelector: '[data-testid="send-button"], button[data-testid="fruitjuice-send-button"], button[aria-label*="Send"], button[aria-label*="Enviar"]'
        }
    ],
    'claude.ai': [
        {
            inputSelector: 'div.ProseMirror[contenteditable="true"], div[contenteditable="true"]',
            buttonContainerSelector: 'button[aria-label*="Send"], button[aria-label*="send"], button:has(svg)'
        }
    ],
    'gemini.google.com': [
        {
            inputSelector: 'rich-textarea div[contenteditable="true"], div.ql-editor[contenteditable="true"], textarea',
            buttonContainerSelector: 'button.send-button, [aria-label*="Enviar"], [aria-label*="Send"], button[mat-icon-button]'
        }
    ],
    'aistudio.google.com': [
        {
            inputSelector: 'textarea, ms-text-chunk textarea, div[contenteditable="true"]',
            buttonContainerSelector: 'button[aria-label*="Run"], button.run-button'
        }
    ],
    'grok.com': [
        {
            inputSelector: 'textarea, div[contenteditable="true"]',
            buttonContainerSelector: 'button[type="submit"], button[aria-label*="Send"], button[aria-label*="Enviar"]'
        }
    ],
    'chat.mistral.ai': [
        {
            inputSelector: 'textarea, div[contenteditable="true"]',
            buttonContainerSelector: 'button[type="submit"], button[aria-label*="Send"], button[aria-label*="Enviar"]'
        }
    ],
    'lumo.proton.me': [
        {
            inputSelector: 'textarea, div[contenteditable="true"]',
            buttonContainerSelector: 'button[type="submit"], button[aria-label*="Send"]'
        }
    ],
    'lovable.dev': [
        {
            inputSelector: 'textarea, [contenteditable="true"]',
            buttonContainerSelector: 'button[type="submit"], button[aria-label*="Send"]'
        }
    ],
    'replit.com': [
        {
            inputSelector: 'textarea, [contenteditable="true"]',
            buttonContainerSelector: 'button[type="submit"], button[aria-label*="Send"]'
        }
    ]
};

function getDomainDefaultConfigs() {
    const host = window.location.hostname;
    if (DEFAULT_SITE_CONFIGS[host]) return DEFAULT_SITE_CONFIGS[host];
    for (const [domain, configs] of Object.entries(DEFAULT_SITE_CONFIGS)) {
        if (host === domain || host.endsWith('.' + domain) || host.includes(domain)) {
            return configs;
        }
    }
    return null;
}

chrome.storage.local.get({ savedSites: {}, enabled: true }, (items) => {
    isExtensionEnabled = items.enabled;
    let configData = items.savedSites[window.location.hostname];
    
    // Fallback a configuración integrada de fábrica si el usuario no tiene reglas manuales aquí
    if (!configData || (Array.isArray(configData) && configData.length === 0)) {
        configData = getDomainDefaultConfigs();
    }

    if (configData) {
        if (Array.isArray(configData)) {
            activeConfigs = configData;
        } else if (typeof configData === 'string') {
            activeConfigs = [{ inputSelector: configData, buttonContainerSelector: null }];
        } else {
            activeConfigs = [configData];
        }
    }
});

/* ========== UNIVERSAL PICKER LOGIC ========== */
let pickerActive = false;
let currentHighlighted = null;
let pickerStep = 1;
let tempInputSelector = null;

function getCssSelector(el) {
    if (el.tagName.toLowerCase() == "html") return "html";
    let str = el.tagName.toLowerCase();
    
    // Prefer static stable attributes for SPA robustness
    const robustAttrs = ['data-testid', 'aria-label', 'name', 'placeholder'];
    for (let attr of robustAttrs) {
        if (el.hasAttribute(attr)) {
            const val = el.getAttribute(attr);
            if (val && !val.match(/^\d+$/)) { // Evitar solo números
                return `${str}[${attr}="${CSS.escape(val)}"]`;
            }
        }
    }

    if (el.id && !el.id.match(/\d+/)) { 
        return str + "#" + CSS.escape(el.id); 
    }
    
    let classes = Array.from(el.classList).filter(c => !c.startsWith('boost-my-prompt'));
    if (classes.length > 0) {
        str += "." + classes.map(c => CSS.escape(c)).join(".");
    }
    
    let parent = el.parentNode;
    if (parent && parent.tagName && parent.tagName.toLowerCase() !== 'body') {
        str = getCssSelector(parent) + ' > ' + str;
    }
    return str;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === 'START_PICKER_MODE') {
        startPickerMode();
        sendResponse({ started: true });
        return true;
    }
});

function startPickerMode() {
    pickerActive = true;
    pickerStep = 1;
    tempInputSelector = null;
    document.addEventListener('mouseover', highlightElement, true);
    document.addEventListener('mouseout', removeHighlight, true);
    document.addEventListener('click', selectElement, true);
    document.addEventListener('keydown', handlePickerKeydown, true);
    showToast('Wand Setup (Step 1/2): Click the Text Input area used for prompting. (Press ESC to cancel)', 5000);
}

function stopPickerMode() {
    pickerActive = false;
    document.removeEventListener('mouseover', highlightElement, true);
    document.removeEventListener('mouseout', removeHighlight, true);
    document.removeEventListener('click', selectElement, true);
    document.removeEventListener('keydown', handlePickerKeydown, true);
    if (currentHighlighted) {
        currentHighlighted.classList.remove('boost-my-prompt-picker-highlight');
        currentHighlighted = null;
    }
}

function handlePickerKeydown(e) {
    if (!pickerActive) return;
    if (e.key === 'Escape') {
        stopPickerMode();
        showToast('Wand Setup cancelled.');
    }
}

function highlightElement(e) {
    if (!pickerActive) return;
    if (currentHighlighted) {
        currentHighlighted.classList.remove('boost-my-prompt-picker-highlight');
    }
    currentHighlighted = e.target;
    currentHighlighted.classList.add('boost-my-prompt-picker-highlight');
}

function removeHighlight(e) {
    if (!pickerActive) return;
    if (e.target) {
        e.target.classList.remove('boost-my-prompt-picker-highlight');
    }
}

function selectElement(e) {
    if (!pickerActive) return;
    e.preventDefault();
    e.stopPropagation();
    
    if (pickerStep === 1) {
        tempInputSelector = getCssSelector(e.target);
        pickerStep = 2;
        removeHighlight(e);
        showToast('Wand Setup (Step 2/2): Now, click the action buttons container where the Wand should be placed.', 8000);
        return;
    }

    if (pickerStep === 2) {
        const btnSelector = getCssSelector(e.target);
        stopPickerMode();
        
        const hostname = window.location.hostname;
        chrome.storage.local.get({ savedSites: {} }, (items) => {
            const savedSites = items.savedSites;
            
            let existing = savedSites[hostname];
            if (!Array.isArray(existing)) {
                if (typeof existing === 'string') {
                    existing = [{ inputSelector: existing, buttonContainerSelector: null }];
                } else if (existing && typeof existing === 'object') {
                    existing = [existing];
                } else {
                    existing = [];
                }
            }
            
            const newConfig = {
                inputSelector: tempInputSelector,
                buttonContainerSelector: btnSelector
            };
            
            // Avoid extreme duplicates
            const isDuplicate = existing.some(c => c.inputSelector === tempInputSelector && c.buttonContainerSelector === btnSelector);
            if (!isDuplicate) {
                existing.push(newConfig);
            }

            savedSites[hostname] = existing;
            
            chrome.storage.local.set({ savedSites }, () => {
                 showToast(`Wand configured perfectly for ${hostname}! ✨ (${existing.length} rules active)`);
                 activeConfigs = existing;
                 injectWand(); // Try to inject immediately
            });
        });
    }
}

function showToast(msg, ms = 4000) {
    // Remove existing toasts
    document.querySelectorAll('.boost-my-prompt-toast').forEach(t => t.remove());

    let t = document.createElement('div');
    t.className = 'boost-my-prompt-toast';
    t.textContent = msg;
    t.style.position = 'fixed'; t.style.top = '20px'; t.style.left = '50%';
    t.style.transform = 'translateX(-50%)';
    t.style.background = '#7c3aed'; t.style.color = '#fff';
    t.style.padding = '12px 24px'; t.style.borderRadius = '8px';
    t.style.zIndex = '2147483647'; t.style.fontWeight = '500'; t.style.fontFamily = 'sans-serif';
    t.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms);
}

let currentMasterContainer = null;
let currentWandWrapper = null;
let currentStopWrapper = null;
let currentCompressWrapper = null;
let currentWandButton = null;
let currentStopButton = null;
let currentThinkingBubble = null;
let currentThinkingSpinner = null;
let currentThinkingText = null;

let activeRequestId = 0;
let isRequestAborted = false;

// --- CLI-style Animated Thinking Phrases (125+ creative, witty & agentic prompts) ---
const AGENT_THINKING_PHRASES = [
    // 🧠 Neuronas & Modelos
    "Reorganizando sinapsis cuánticas...",
    "Desempolvando adjetivos de alta gama...",
    "Negociando con la musa digital...",
    "Traduciendo intenciones a hiper-precisión...",
    "Consultando el oráculo de parámetros...",
    "Eliminando ambigüedad y ruido cósmico...",
    "Calibrando la varita mágica...",
    "Invocando sabiduría de silicio...",
    "Optimizando la arquitectura del pensamiento...",
    "Entrenando a los duendecillos del prompt...",
    "Evitando alucinaciones cuánticas...",
    "Alineando vectores semánticos...",
    "Cocinando una respuesta cinco estrellas...",
    "Inyectando claridad cristalina...",
    "Destilando ingenio en estado puro...",
    "Puliendo la prosa a nivel maestro...",
    "Sintonizando frecuencias neuronales...",
    "Compilando genialidad...",
    "Sobornando a los pesos del modelo...",
    "Optimizando la temperatura creativa...",
    "Despertando a las capas ocultas...",
    "Buscando inspiración en el espacio latente...",
    "Descargando neuronas adicionales...",
    "Comprobando la coherencia semántica...",
    "Ajustando hiperparámetros del ingenio...",
    "Desenredando tokens rebeldes...",
    "Alimentando a los transformers con café...",
    "Evitando bucles de sobrepensamiento...",
    "Afinando el gradiente de genialidad...",
    "Extrayendo sabiduría de 175B parámetros...",
    "Cargando matriz de lucidez...",
    "Sincronizando el hemisferio digital...",
    "Encendiendo las GPUs de la imaginación...",
    "Filtrando clichés y respuestas genéricas...",
    "Maximizando el IQ del prompt...",
    "Conectando cables cuánticos...",
    "Reescribiendo la realidad en markdown...",
    "Explorando dimensiones ocultas del texto...",
    "Calculando la masa crítica de creatividad...",
    "Desfragmentando la nube de ideas...",

    // 💻 Programación & Geek Humor
    "Compilando ideas sin advertencias...",
    "Casteando texto básico a nivel pro...",
    "Haciendo git commit a la inspiración...",
    "Resolviendo merge conflicts mentales...",
    "Optimizando queries a la creatividad...",
    "Borrando console.log de la mente...",
    "Instalando dependencias de elocuencia...",
    "Ejecutando pnpm add genialidad...",
    "Refactorizando la intención original...",
    "Evitando NullPointer en las ideas...",
    "Limpiando la caché de pensamientos...",
    "Pasando tests unitarios de estilo...",
    "Elevando privilegios a sudo prompt...",
    "Desplegando magia a producción...",
    "Verificando el checksum del contexto...",
    "Poniendo las ideas en Docker containers...",
    "Acelerando con multithreading mental...",
    "Haciendo un fetch a la iluminación...",
    "Resolviendo promesas de calidad...",
    "Minimizando la latencia del ingenio...",
    "Eliminando fugas de memoria creativa...",
    "Aplicando debounce a la indecisión...",
    "Renderizando ideas a 120 FPS...",
    "Configurando webhooks con la brillantez...",
    "Indexando el mapa conceptual...",

    // ✨ Magia, Alquimia & Varita
    "Batiendo poción de coherencia...",
    "Canalizando maná sintético...",
    "Consultando el grimorio de los prompts...",
    "Pulimentando la punta de la varita...",
    "Lanzando hechizo de clarividencia...",
    "Destilando esencia de brillantez...",
    "Transmutando texto simple en oro puro...",
    "Encendiendo las runas del lenguaje...",
    "Alineando planetas y algoritmos...",
    "Invocando al dios de la sintaxis...",
    "Encantando los signos de puntuación...",
    "Mezclando lógica y hechicería...",
    "Dibujando el círculo de transmutación...",
    "Recargando cristales de precisión...",
    "Sintonizando la frecuencia mágica...",
    "Desbloqueando el arcano mayor...",
    "Disolviendo dudas en éter...",
    "Activando el aura de productividad...",
    "Esparciendo polvo de hadas digital...",
    "Desatando el potencial oculto...",

    // ✍️ Retórica & Redacción Premium
    "Eligiendo las palabras más elegantes...",
    "Afilando metáforas afiladas...",
    "Estructurando argumentos sólidos...",
    "Borrando redundancias innecesarias...",
    "Elevando el tono profesional...",
    "Añadiendo una pizca de persuasión...",
    "Esculpiendo el párrafo perfecto...",
    "Buscando sinónimos deslumbrantes...",
    "Bordando la prosa con maestría...",
    "Eliminando palabras de relleno...",
    "Subiendo el nivel de sofisticación...",
    "Añadiendo contexto quirúrgico...",
    "Puliendo la estructura retórica...",
    "Dando forma a la idea maestra...",
    "Organizando la jerarquía visual...",
    "Tejiendo coherencia discursiva...",
    "Subrayando los puntos clave...",
    "Convirtiendo borradores en obras de arte...",
    "Ajustando el ritmo de lectura...",
    "Añadiendo impacto a cada frase...",

    // 🚀 Sci-Fi & Agentes del Futuro
    "Teletransportando datos interdimensionales...",
    "Entrevistando a un clon digital...",
    "Viajando al futuro para traer la respuesta...",
    "Desviando energía al motor de curvatura...",
    "Comprobando la matriz del continuo...",
    "Calculando probabilidades con precisión...",
    "Escaneando el ciberespacio por ideas...",
    "Hackeando el bloqueo del escritor...",
    "Calibrando el condensador de flujo...",
    "Navegando el hiperespacio textual...",
    "Conversando con satélites distantes...",
    "Sintetizando luz estelar en palabras...",
    "Monitoreando señales cósmicas...",
    "Ajustando el compensador de Heisen-prompt...",
    "Generando gravedad semántica...",
    "Descifrando frecuencias alienígenas...",
    "Cargando el cañón de ideas...",
    "Estabilizando el vórtice de datos...",

    // 😄 Ingenio & Simpatía
    "Poniéndole ruedas a tus ideas...",
    "Buscando las gafas de pensar...",
    "Dándole una vuelta de tuerca al asunto...",
    "Sacándole brillo a la redacción...",
    "Amasando la masa de la creatividad...",
    "Bebiendo un sorbo de café virtual...",
    "Poniéndose el esmoquin de redactar...",
    "Atando los cabos sueltos del prompt...",
    "Echándole leña al fuego neuronal...",
    "Pintando el lienzo con palabras...",
    "Ajustándose la corbata cuántica...",
    "Desenvolviendo el paquete de ideas...",
    "Midiendo dos veces, cortando una...",
    "Colocando la cereza en el pastel...",
    "Casi listo, afinando el último detalle..."
];

const CLI_SPINNERS = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
let spinnerFrameIndex = 0;
let spinnerInterval = null;
let phraseInterval = null;
let lastSelectedPhrase = null;

function getRandomPhrase() {
    if (!AGENT_THINKING_PHRASES || AGENT_THINKING_PHRASES.length === 0) return "Pensando...";
    let chosen = null;
    do {
        const randomIndex = Math.floor(Math.random() * AGENT_THINKING_PHRASES.length);
        chosen = AGENT_THINKING_PHRASES[randomIndex];
    } while (chosen === lastSelectedPhrase && AGENT_THINKING_PHRASES.length > 1);

    lastSelectedPhrase = chosen;
    return chosen;
}

function positionThinkingBubble() {
    if (!currentThinkingBubble) return;

    // Ensure it is mounted directly in document.body to prevent parent clipping / overflow:hidden
    if (currentThinkingBubble.parentElement !== document.body) {
        document.body.appendChild(currentThinkingBubble);
    }

    let targetEl = currentWandWrapper || currentMasterContainer;
    if (!targetEl || !targetEl.isConnected) {
        targetEl = document.querySelector('.boost-my-prompt-wand-wrapper') || document.querySelector('.boost-my-prompt-master-container');
    }

    if (!targetEl) return;

    const rect = targetEl.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    // Get bubble dimensions
    const bubbleRect = currentThinkingBubble.getBoundingClientRect();
    const bubbleWidth = bubbleRect.width || 220;
    const bubbleHeight = bubbleRect.height || 36;

    // Place floating right above the wand button
    let top = rect.top - bubbleHeight - 10;
    let left = rect.right - bubbleWidth;

    // Boundary protections for viewport
    if (top < 10) {
        // If not enough room on top, place below the wand
        top = rect.bottom + 10;
    }
    if (left < 10) left = 10;
    if (left + bubbleWidth > window.innerWidth - 10) {
        left = window.innerWidth - bubbleWidth - 10;
    }

    currentThinkingBubble.style.top = `${Math.round(top)}px`;
    currentThinkingBubble.style.left = `${Math.round(left)}px`;
}

function startThinkingAnimation() {
    if (!currentThinkingBubble || !currentThinkingSpinner || !currentThinkingText) return;

    // Mount to body and position on top of everything
    if (currentThinkingBubble.parentElement !== document.body) {
        document.body.appendChild(currentThinkingBubble);
    }

    spinnerFrameIndex = Math.floor(Math.random() * CLI_SPINNERS.length);

    currentThinkingSpinner.textContent = CLI_SPINNERS[spinnerFrameIndex];
    currentThinkingText.textContent = getRandomPhrase();
    currentThinkingText.classList.remove('fade-out');

    currentThinkingBubble.classList.add('visible');
    positionThinkingBubble();

    // Spinner glyph animation (~80ms)
    if (spinnerInterval) clearInterval(spinnerInterval);
    spinnerInterval = setInterval(() => {
        spinnerFrameIndex = (spinnerFrameIndex + 1) % CLI_SPINNERS.length;
        if (currentThinkingSpinner) {
            currentThinkingSpinner.textContent = CLI_SPINNERS[spinnerFrameIndex];
        }
    }, 80);

    // Phrase rotation animation (~3500ms) with random selection and crossfade
    if (phraseInterval) clearInterval(phraseInterval);
    phraseInterval = setInterval(() => {
        if (!currentThinkingText) return;
        currentThinkingText.classList.add('fade-out');
        setTimeout(() => {
            if (!currentThinkingText) return;
            currentThinkingText.textContent = getRandomPhrase();
            currentThinkingText.classList.remove('fade-out');
            positionThinkingBubble();
        }, 220);
    }, 3500);
}

function stopThinkingAnimation() {
    if (spinnerInterval) {
        clearInterval(spinnerInterval);
        spinnerInterval = null;
    }
    if (phraseInterval) {
        clearInterval(phraseInterval);
        phraseInterval = null;
    }
    if (currentThinkingBubble) {
        currentThinkingBubble.classList.remove('visible');
    }
}

// --- Progress state ---
let progressInterval = null;
let currentProgress = 0;
let progressStartTime = 0;
let ringFg = null;
let pctLabel = null;
let progressRingSvg = null;

const RING_CIRCUMFERENCE = 2 * Math.PI * 15; // radius = 15

const WAND_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-wand-2"><path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/></svg>`;
const STOP_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-square"><rect width="16" height="16" x="4" y="4" rx="2.5"/></svg>`;
const COMPRESS_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-scissors"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`;

function showStopButton() {
    if (currentStopWrapper) {
        currentStopWrapper.classList.add('visible');
    }
}

function hideStopButton() {
    if (currentStopWrapper) {
        currentStopWrapper.classList.remove('visible');
    }
}

function handleStopClick(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    isRequestAborted = true;
    activeRequestId++;
    cancelProgress();
    stopThinkingAnimation();
    if (currentWandWrapper) currentWandWrapper.classList.remove('loading');
    hideStopButton();
    showToast("Generación detenida ⏹️", 3000);
}

// ========== Progress Ring Helpers ==========

/**
 * Inverted progress curve (ease-in): starts slow, accelerates over time.
 * Designed for long waits (local models can take up to ~5 min).
 *
 * Timeline:
 *   0-2s   →  0% to 2%   (quick tick so ring visibly starts)
 *   ~30s   →  ~3%
 *   ~60s   →  ~6%         (slow, but clearly moving)
 *   ~120s  →  ~17%        (picking up speed)
 *   ~180s  →  ~35%        (accelerating noticeably)
 *   ~240s  →  ~61%        (fast now)
 *   ~300s  →  ~95%        (almost full, never hits 100)
 *
 * For fast API calls (2-5s), it shows ~2% then snaps to 100%.
 */
function getSimulatedProgress(elapsedMs) {
    const s = elapsedMs / 1000;

    // Quick initial tick so the ring visibly appears (0 → 2% in 2s)
    if (s <= 2) {
        return 2 * (s / 2);
    }

    // Ease-in quadratic: starts slow, continuously accelerates
    // Horizon of ~5 minutes (300s)
    const maxTime = 300;
    const t = Math.min((s - 2) / (maxTime - 2), 1);
    return 2 + 93 * t * t;
}

function setRingProgress(percent) {
    if (!ringFg || !pctLabel) return;
    const offset = RING_CIRCUMFERENCE * (1 - percent / 100);
    ringFg.style.strokeDashoffset = offset;
    pctLabel.textContent = `${Math.round(percent)}%`;
}

function startProgress() {
    currentProgress = 0;
    progressStartTime = Date.now();

    if (progressRingSvg) {
        progressRingSvg.classList.add('active');
        progressRingSvg.classList.remove('complete');
    }
    if (pctLabel) pctLabel.classList.add('active');

    setRingProgress(0);
    startThinkingAnimation();

    progressInterval = setInterval(() => {
        const elapsed = Date.now() - progressStartTime;
        currentProgress = getSimulatedProgress(elapsed);
        setRingProgress(currentProgress);
    }, 80); // update ~12 times/sec for smoothness
}

function completeProgress(callback) {
    if (progressInterval) {
        clearInterval(progressInterval);
        progressInterval = null;
    }

    stopThinkingAnimation();

    // Animate to 100%
    setRingProgress(100);
    if (progressRingSvg) {
        progressRingSvg.classList.add('complete');
    }

    // After the completion animation, hide ring + label
    setTimeout(() => {
        if (progressRingSvg) {
            progressRingSvg.classList.remove('active', 'complete');
        }
        if (pctLabel) pctLabel.classList.remove('active');
        setRingProgress(0); // reset for next use
        if (callback) callback();
    }, 900);
}

function cancelProgress() {
    if (progressInterval) {
        clearInterval(progressInterval);
        progressInterval = null;
    }
    stopThinkingAnimation();
    if (progressRingSvg) {
        progressRingSvg.classList.remove('active', 'complete');
    }
    if (pctLabel) pctLabel.classList.remove('active');
    setRingProgress(0);
}

// ========== Button Creation ==========

function createWandButton() {
    if (currentMasterContainer) return currentMasterContainer;

    const masterContainer = document.createElement('div');
    masterContainer.className = 'boost-my-prompt-master-container';

    // Wrapper 1: Wand
    const wandWrapper = document.createElement('div');
    wandWrapper.className = 'boost-my-prompt-wand-wrapper';

    // SVG Progress Ring
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.classList.add('boost-my-prompt-progress-ring');
    svg.setAttribute('width', '36');
    svg.setAttribute('height', '36');
    svg.setAttribute('viewBox', '0 0 36 36');

    // Gradient definition
    const defs = document.createElementNS(svgNS, 'defs');
    const grad = document.createElementNS(svgNS, 'linearGradient');
    grad.id = 'boost-progress-gradient';
    grad.setAttribute('x1', '0%');
    grad.setAttribute('y1', '0%');
    grad.setAttribute('x2', '100%');
    grad.setAttribute('y2', '0%');

    const stop1 = document.createElementNS(svgNS, 'stop');
    stop1.setAttribute('offset', '0%');
    stop1.setAttribute('stop-color', '#c084fc'); // light purple
    const stop2 = document.createElementNS(svgNS, 'stop');
    stop2.setAttribute('offset', '100%');
    stop2.setAttribute('stop-color', '#7c3aed'); // deeper purple

    grad.appendChild(stop1);
    grad.appendChild(stop2);
    defs.appendChild(grad);
    svg.appendChild(defs);

    // Background track
    const bgCircle = document.createElementNS(svgNS, 'circle');
    bgCircle.classList.add('ring-bg');
    bgCircle.setAttribute('cx', '18');
    bgCircle.setAttribute('cy', '18');
    bgCircle.setAttribute('r', '15');
    svg.appendChild(bgCircle);

    // Foreground progress arc
    const fgCircle = document.createElementNS(svgNS, 'circle');
    fgCircle.classList.add('ring-fg');
    fgCircle.setAttribute('cx', '18');
    fgCircle.setAttribute('cy', '18');
    fgCircle.setAttribute('r', '15');
    svg.appendChild(fgCircle);

    progressRingSvg = svg;
    ringFg = fgCircle;

    // Percentage label
    const label = document.createElement('span');
    label.className = 'boost-my-prompt-pct-label';
    label.textContent = '0%';
    pctLabel = label;

    // The Wand button itself
    const wandBtn = document.createElement('button');
    wandBtn.className = 'boost-my-prompt-wand-btn';
    wandBtn.innerHTML = WAND_ICON;
    wandBtn.title = 'Boost your prompt ✨';
    wandBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await handleWandClick();
    });

    currentWandButton = wandBtn;

    wandWrapper.appendChild(svg);
    wandWrapper.appendChild(wandBtn);
    wandWrapper.appendChild(label);
    currentWandWrapper = wandWrapper;

    // Wrapper 2: Stop Button (shown only when processing)
    const stopWrapper = document.createElement('div');
    stopWrapper.className = 'boost-my-prompt-wand-wrapper stop-wrapper';

    const stopBtn = document.createElement('button');
    stopBtn.className = 'boost-my-prompt-wand-btn boost-my-prompt-stop-btn';
    stopBtn.innerHTML = STOP_ICON;
    stopBtn.title = 'Detener generación / Stop ⏹️';
    stopBtn.addEventListener('click', (e) => {
        handleStopClick(e);
    });

    currentStopButton = stopBtn;
    stopWrapper.appendChild(stopBtn);
    currentStopWrapper = stopWrapper;

    // Wrapper 3: Compress
    const compressWrapper = document.createElement('div');
    compressWrapper.className = 'boost-my-prompt-wand-wrapper compress-wrapper';

    const compressBtn = document.createElement('button');
    compressBtn.className = 'boost-my-prompt-wand-btn';
    compressBtn.innerHTML = COMPRESS_ICON;
    compressBtn.title = 'Compress Prompt (T9) ✂️';
    compressBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await handleCompressClick();
    });

    compressWrapper.appendChild(compressBtn);
    currentCompressWrapper = compressWrapper;

    // Thinking Bubble (Mounted to body to prevent container clipping)
    let thinkingBubble = document.querySelector('.boost-my-prompt-thinking-bubble');
    if (!thinkingBubble) {
        thinkingBubble = document.createElement('div');
        thinkingBubble.className = 'boost-my-prompt-thinking-bubble';

        const spinnerSpan = document.createElement('span');
        spinnerSpan.className = 'thinking-spinner';
        spinnerSpan.textContent = '⠋';

        const textSpan = document.createElement('span');
        textSpan.className = 'thinking-text';
        textSpan.textContent = 'Pensando...';

        thinkingBubble.appendChild(spinnerSpan);
        thinkingBubble.appendChild(textSpan);
        document.body.appendChild(thinkingBubble);
    }

    currentThinkingBubble = thinkingBubble;
    currentThinkingSpinner = thinkingBubble.querySelector('.thinking-spinner');
    currentThinkingText = thinkingBubble.querySelector('.thinking-text');

    masterContainer.appendChild(wandWrapper);
    masterContainer.appendChild(stopWrapper);
    masterContainer.appendChild(compressWrapper);

    currentMasterContainer = masterContainer;
    return masterContainer;
}

// ========== Input Helpers ==========

function findActualInput(element) {
    if (!element) return null;
    
    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
        return element;
    }

    // Queremos encontrar la RAÍZ del contenteditable (por si seleccionó un párrafo interno <p> o <span>)
    const rootCE = element.closest('[contenteditable], textarea, input');
    if (rootCE) return rootCE;

    // Buscamos hacia abajo (por si hizo clic en un div contenedor gigante)
    const innerCE = element.querySelector('[contenteditable], textarea, input[type="text"]');
    if (innerCE) return innerCE;

    if (element.isContentEditable) return element;

    return element; // Fallback
}

function getTextFromInput(baseElement) {
    const element = findActualInput(baseElement);
    if (!element) return '';
    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
        return element.value;
    } else if (element.isContentEditable || element.hasAttribute('contenteditable')) {
        return element.innerText || element.textContent;
    }
    return '';
}

function setTextToInput(baseElement, text) {
    const element = findActualInput(baseElement);
    if (!element) return;
    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
        element.value = '';
        element.value = text;
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (element.isContentEditable || element.hasAttribute('contenteditable')) {
        element.focus();

        // 1. Seleccionamos el contenido internamente de forma explícita
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(element);
        selection.removeAllRanges();
        selection.addRange(range);

        // 2. Ejecutamos un "Delete" nativo. 
        // Esto obliga a ProseMirror (ChatGPT) y React a borrar su estado interno de texto.
        document.execCommand('delete', false, null);

        // 3. Insertamos el nuevo texto limpio
        document.execCommand('insertText', false, text);
        
        // Despachamos evento genérico por si algún framework secundario lo requiere
        element.dispatchEvent(new Event('input', { bubbles: true }));
    }
}

function resolveInputTarget() {
    let inputArea = null;

    // 1. Intentar con las configuraciones activas del sitio
    if (activeConfigs && activeConfigs.length > 0) {
        for (const config of activeConfigs) {
            try {
                if (config && config.inputSelector) {
                    const el = getVisibleElement(config.inputSelector);
                    if (el) {
                        inputArea = findActualInput(el);
                        if (inputArea) return inputArea;
                    }
                }
            } catch (e) {}
        }
    }

    // 2. Intentar con los selectores de fábrica para este dominio
    const domainConfigs = getDomainDefaultConfigs();
    if (domainConfigs && Array.isArray(domainConfigs)) {
        for (const config of domainConfigs) {
            try {
                if (config && config.inputSelector) {
                    const el = getVisibleElement(config.inputSelector);
                    if (el) {
                        inputArea = findActualInput(el);
                        if (inputArea) return inputArea;
                    }
                }
            } catch (e) {}
        }
    }

    // 3. Intentar con el elemento activo en foco
    if (document.activeElement) {
        const act = document.activeElement;
        if (
            act.tagName === 'TEXTAREA' || 
            act.tagName === 'INPUT' || 
            act.isContentEditable || 
            act.getAttribute('contenteditable') === 'true'
        ) {
            inputArea = findActualInput(act);
            if (inputArea) return inputArea;
        }
    }

    // 4. Intentar con selectores universales comunes de plataformas de IA
    const commonSelectors = [
        '#prompt-textarea',
        'div.ProseMirror[contenteditable="true"]',
        'rich-textarea div[contenteditable="true"]',
        'div.ql-editor[contenteditable="true"]',
        'textarea[data-id]',
        'textarea[placeholder]',
        'div[contenteditable="true"][data-placeholder]',
        'div[contenteditable="true"]',
        'textarea',
        '[contenteditable="true"]'
    ];

    for (const sel of commonSelectors) {
        try {
            const el = getVisibleElement(sel);
            if (el) {
                inputArea = findActualInput(el);
                if (inputArea) return inputArea;
            }
        } catch (e) {}
    }

    // 5. Escaneo por elementos visibles que tengan texto escrito
    const allCandidates = document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable=""], input[type="text"]');
    for (const el of allCandidates) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            const txt = getTextFromInput(el);
            if (txt && txt.trim()) {
                return findActualInput(el);
            }
        }
    }

    // 6. Último recurso: primer input visible en pantalla
    for (const el of allCandidates) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            return findActualInput(el);
        }
    }

    return null;
}

// ========== Main Handlers ==========

async function handleWandClick() {
    const inputArea = resolveInputTarget();

    if (!inputArea) {
        showToast("Error: No se encontró la caja de texto. Trata de reconfigurar la varita.", 4000);
        return;
    }

    const textToImprove = getTextFromInput(inputArea);

    if (!textToImprove || !textToImprove.trim()) {
        showToast("Escribe algo en la caja de texto primero ✍️", 4000);
        return;
    }

    // Start loading + progress + stop button
    activeRequestId++;
    const currentReqId = activeRequestId;
    isRequestAborted = false;

    if (currentWandWrapper) currentWandWrapper.classList.add('loading');
    startProgress();
    showStopButton();

    try {
        if (!chrome.runtime || !chrome.runtime.sendMessage) {
            cancelProgress();
            hideStopButton();
            if (currentWandWrapper) currentWandWrapper.classList.remove('loading');
            alert('Boost my prompT was updated. Please refresh THIS page to use the new version.');
            return;
        }

        chrome.runtime.sendMessage({ action: 'boostPrompt', text: textToImprove }, (response) => {
            if (currentReqId !== activeRequestId || isRequestAborted) {
                // Request was canceled by user, do nothing
                return;
            }

            hideStopButton();

            if (chrome.runtime.lastError) {
                cancelProgress();
                if (currentWandWrapper) currentWandWrapper.classList.remove('loading');
                console.error("Extension runtime error:", chrome.runtime.lastError);
                if (chrome.runtime.lastError.message.includes('Extension context invalidated')) {
                    alert('Boost my prompT was updated. Please refresh THIS page to use the new version.');
                } else {
                    alert(`Boost my prompT error: ${chrome.runtime.lastError.message}`);
                }
                return;
            }

            if (response && response.error) {
                cancelProgress();
                if (currentWandWrapper) currentWandWrapper.classList.remove('loading');
                alert(`Boost my prompT error: ${response.error}`);
                return;
            }

            if (response && response.success && response.improvedText) {
                // Complete progress animation, then set text
                completeProgress(() => {
                    if (currentReqId !== activeRequestId || isRequestAborted) return;
                    if (currentWandWrapper) currentWandWrapper.classList.remove('loading');
                    setTextToInput(inputArea, response.improvedText);
                });
            } else {
                cancelProgress();
                if (currentWandWrapper) currentWandWrapper.classList.remove('loading');
            }
        });
    } catch (err) {
        if (currentReqId !== activeRequestId || isRequestAborted) return;
        hideStopButton();
        cancelProgress();
        if (currentWandWrapper) currentWandWrapper.classList.remove('loading');
        if (err.message && err.message.includes('Extension context invalidated')) {
            alert('Boost my prompT was updated. Please refresh THIS page to use the new version.');
        } else {
            console.error("Wand click error:", err);
            alert(`Boost my prompT error: ${err.message}`);
        }
    }
}

async function handleCompressClick() {
    const inputArea = resolveInputTarget();

    if (!inputArea) {
        showToast("Error: No se encontró la caja de texto. Trata de reconfigurar la varita.", 4000);
        return;
    }

    const textToImprove = getTextFromInput(inputArea);

    if (!textToImprove || !textToImprove.trim()) {
        showToast("Escribe algo en la caja de texto primero ✍️", 4000);
        return;
    }

    if (currentCompressWrapper) currentCompressWrapper.classList.add('loading');

    try {
        if (!chrome.runtime || !chrome.runtime.sendMessage) {
            if (currentCompressWrapper) currentCompressWrapper.classList.remove('loading');
            alert('Boost my prompT was updated. Please refresh THIS page to use the new version.');
            return;
        }

        chrome.runtime.sendMessage({ action: 'compressPrompt', text: textToImprove }, (response) => {
            if (currentCompressWrapper) currentCompressWrapper.classList.remove('loading');
            
            if (chrome.runtime.lastError) {
                console.error("Extension runtime error:", chrome.runtime.lastError);
                return;
            }

            if (response && response.error) {
                alert(`Boost my prompT error: ${response.error}`);
                return;
            }

            if (response && response.success && response.improvedText) {
                setTextToInput(inputArea, response.improvedText);
                showToast("Prompt comprimido con éxito ✂️", 2500);
            }
        });
    } catch (err) {
        if (currentCompressWrapper) currentCompressWrapper.classList.remove('loading');
        console.error("Compress click error:", err);
    }
}

// ========== Injection ==========

function getVisibleElement(selector) {
    try {
        const elements = document.querySelectorAll(selector);
        for (const el of elements) {
            const rect = el.getBoundingClientRect();
            // Verifica que tenga tamaño real en pantalla
            if (rect.width > 0 && rect.height > 0) {
                return el;
            }
        }
    } catch (e) {
        throw e; // re-lanzar para que lo agarre el catch superior y limpie el storage si el selector es inválido
    }
    return null;
}

function injectWand(retryCount = 0) {
    try {
        if (!isExtensionEnabled) {
            if (currentMasterContainer && currentMasterContainer.parentElement) {
                currentMasterContainer.parentElement.removeChild(currentMasterContainer);
                currentMasterContainer = null;
                currentWandWrapper = null;
                currentStopWrapper = null;
                currentCompressWrapper = null;
                currentWandButton = null;
                currentStopButton = null;
                currentThinkingBubble = null;
                currentThinkingSpinner = null;
                currentThinkingText = null;
            }
            return;
        }

        if (activeConfigs.length === 0) return;

        let inputArea = null;
        let activeConfig = null;
        
        for (let i = 0; i < activeConfigs.length; i++) {
            const config = activeConfigs[i];
            try {
                // Buscamos SOLO el área que esté visible en la pantalla
                inputArea = getVisibleElement(config.inputSelector);
                if (inputArea) {
                    activeConfig = config;
                    break;
                }
            } catch (queryErr) {
                // Eliminamos config corruptos silenciosamente
                activeConfigs.splice(i, 1);
                i--;
            }
        }
        
        // Sync corrupt trimmers back to storage
        if (activeConfigs.length === 0) {
             // Limpia storage si todo es inválido
             chrome.storage.local.get({ savedSites: {} }, (items) => {
                const savedSites = items.savedSites;
                delete savedSites[window.location.hostname];
                chrome.storage.local.set({ savedSites });
             });
             return;
        }
        
        if (!inputArea) return;

        let buttonContainer = null;
        if (activeConfig.buttonContainerSelector) {
            try {
                buttonContainer = getVisibleElement(activeConfig.buttonContainerSelector);
            } catch (err) {}
            
            // Si hay un contenedor esperado pero no se encuentra aún en el DOM (SPA rendering delay)
            if (!buttonContainer && retryCount < 5) {
                setTimeout(() => injectWand(retryCount + 1), 200);
                return;
            }
        }

        const currentWrapperInDOM = document.querySelector('.boost-my-prompt-master-container');

        const wandEl = createWandButton();
        if (buttonContainer) {
            // Si ya está inyectado pero en el contenedor INCORRECTO (por ejemplo, el de la pantalla Home oculta), lo movemos
            if (!currentWrapperInDOM || currentWrapperInDOM.parentElement !== buttonContainer) {
                wandEl.style.position = 'relative';
                wandEl.style.top = 'auto';
                wandEl.style.left = 'auto';
                wandEl.style.zIndex = '1';
                wandEl.style.display = 'inline-flex';
                buttonContainer.appendChild(wandEl);
            }
        } else {
            // Modo Fixed (cuando no hay botón configurado)
            if (!currentWrapperInDOM) {
                wandEl.style.position = 'fixed';
                wandEl.style.zIndex = '2147483646';
                document.body.appendChild(wandEl);
            }
            positionWand(wandEl, inputArea);
        }
    } catch (e) {
        console.error("injectWand error:", e);
    }
}

function positionWand(wandEl, inputEl) {
    if (!wandEl || !inputEl) return;
    const rect = inputEl.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
        return; // No lo ocultes, simplemente no actualices la posición (SPAs rendering glitches)
    }
    wandEl.style.display = 'inline-flex';
    wandEl.style.top = `${rect.bottom - 46}px`;
    wandEl.style.left = `${rect.right - 46}px`;
}

// Adjust on scroll and resize only if the wand is floating
window.addEventListener('resize', () => {
    if (activeConfigs.length > 0 && currentMasterContainer && currentMasterContainer.style.position === 'fixed') {
        const inputArea = getVisibleElement(activeConfigs[0].inputSelector); // simplification
        if (inputArea) positionWand(currentMasterContainer, inputArea);
    }
    positionThinkingBubble();
});
document.addEventListener('scroll', () => {
    if (activeConfigs.length > 0 && currentMasterContainer && currentMasterContainer.style.position === 'fixed') {
        const inputArea = getVisibleElement(activeConfigs[0].inputSelector);
        if (inputArea) positionWand(currentMasterContainer, inputArea);
    }
    positionThinkingBubble();
}, true);

// Observe DOM for the text area appearing (e.g., SPAs like ChatGPT)
let injectTimeout = null;
const observer = new MutationObserver((mutations) => {
    if (injectTimeout) clearTimeout(injectTimeout);
    injectTimeout = setTimeout(() => {
        injectWand();
    }, 250); // Debounce de 250ms para asegurar que React termine de procesar el DOM nuevo
});

observer.observe(document.body, { childList: true, subtree: true });

// Listen for settings changes to re-evaluate injection
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
        if (changes.enabled !== undefined) {
            isExtensionEnabled = changes.enabled.newValue;
        }
        if (changes.savedSites !== undefined) {
            let configData = changes.savedSites.newValue ? changes.savedSites.newValue[window.location.hostname] : null;
            if (!configData || (Array.isArray(configData) && configData.length === 0)) {
                configData = DEFAULT_SITE_CONFIGS[window.location.hostname] || null;
            }
            if (configData) {
                if (Array.isArray(configData)) {
                    activeConfigs = configData;
                } else if (typeof configData === 'string') {
                    activeConfigs = [{ inputSelector: configData, buttonContainerSelector: null }];
                } else {
                    activeConfigs = [configData];
                }
            } else {
                activeConfigs = [];
                if (currentMasterContainer && currentMasterContainer.parentElement) {
                    currentMasterContainer.parentElement.removeChild(currentMasterContainer);
                    currentMasterContainer = null;
                    currentWandWrapper = null;
                    currentStopWrapper = null;
                    currentCompressWrapper = null;
                    currentWandButton = null;
                    currentStopButton = null;
                    currentThinkingBubble = null;
                    currentThinkingSpinner = null;
                    currentThinkingText = null;
                }
            }
        }
        injectWand();
    }
});
