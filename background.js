chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'compressPrompt') {
        try {
            const compressedText = compressTokens(request.text);
            sendResponse({ success: true, improvedText: compressedText });
        } catch (e) {
            sendResponse({ error: 'Local compression failed: ' + e.message });
        }
        return true;
    }

    if (request.action === 'boostPrompt') {
        const textToImprove = request.text;

        chrome.storage.local.get(
            {
                enabled: true,
                provider: 'openai',
                apiKeys: {},
                providerUrls: { 'ollama-local': 'http://localhost:11434' },
                providerModels: {}
            },
            (settings) => {
                fetch(chrome.runtime.getURL('default_system_prompt.md'))
                    .then(response => response.text())
                    .then(DEFAULT_SYSTEM_PROMPT => {
                        try {
                            const parsed = JSON.parse(DEFAULT_SYSTEM_PROMPT);
                            if (parsed && parsed.content) {
                                DEFAULT_SYSTEM_PROMPT = parsed.content;
                            }
                        } catch (e) { /* It's plain markdown, not JSON, do nothing */ }

                        settings.systemPrompt = DEFAULT_SYSTEM_PROMPT;

                        // Map the active provider's specific settings dynamically
                        settings.apiKey = settings.apiKeys[settings.provider] || '';
                        settings.ollamaUrl = settings.providerUrls[settings.provider] || '';
                        settings.ollamaModel = settings.providerModels[settings.provider] || '';
                        if (!settings.enabled) {
                            sendResponse({ error: 'Extension is disabled' });
                            return;
                        }

                        if (!settings.apiKey && settings.provider !== 'ollama-local' && settings.provider !== 'ollama-remote') {
                            sendResponse({ error: 'API Key is missing. Please configure it in the extension settings.' });
                            return;
                        }

                        if ((settings.provider === 'ollama-local' || settings.provider === 'ollama-remote') && (!settings.ollamaUrl || !settings.ollamaModel)) {
                            sendResponse({ error: 'Ollama URL or Model is missing. Please configure them in the extension settings.' });
                            return;
                        }

                        boostPromptWithAI(textToImprove, settings)
                            .then(improvedText => sendResponse({ success: true, improvedText }))
                            .catch(error => sendResponse({ error: error.message }));
                    })
                    .catch(error => {
                        console.error('Failed to load default system prompt:', error);
                        sendResponse({ error: 'Failed to load default system prompt' });
                    });
            }
        );

        return true; // Indicates we will send response asynchronously
    }
});

async function boostPromptWithAI(text, settings) {
    let result = '';
    if (settings.provider === 'openai') {
        result = await callOpenAI(text, settings);
    } else if (settings.provider === 'inception') {
        result = await callInception(text, settings);
    } else if (settings.provider === 'openrouter') {
        result = await callOpenRouter(text, settings);
    } else if (settings.provider === 'gemini') {
        result = await callGemini(text, settings);
    } else if (settings.provider === 'anthropic') {
        result = await callAnthropic(text, settings);
    } else if (settings.provider === 'ollama-local' || settings.provider === 'ollama-remote') {
        result = await callOllama(text, settings);
    } else {
        throw new Error(`Unsupported provider selected: "${settings.provider}". Please refresh the page and make sure the extension is updated.`);
    }

    // Safety guard output guardrail
    const trimmed = result.trim();
    if (
        trimmed === 'User Safety: safe' ||
        trimmed === '{"User Safety": "safe"}' ||
        trimmed === '{"User Safety": safe}' ||
        trimmed.toLowerCase() === 'user safety: safe'
    ) {
        throw new Error(`El modelo seleccionado devolvió una etiqueta de moderación ('User Safety: safe'). Asegúrate de elegir un modelo generativo de chat (ej. llama3.2, gpt-4o-mini, gemini-1.5-flash) en la configuración de la extensión y no un modelo de seguridad (Guard/Moderation).`);
    }

    return result;
}

async function callOllama(text, settings) {
    let baseUrl = settings.ollamaUrl;
    if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
    }

    const headers = {
        'Content-Type': 'application/json'
    };

    if (settings.apiKey) {
        headers['Authorization'] = `Bearer ${settings.apiKey}`;
    }

    const isV1 = baseUrl.endsWith('/v1');
    const endpoint = isV1 ? `${baseUrl}/chat/completions` : `${baseUrl}/api/chat`;

    const bodyData = {
        model: settings.ollamaModel || 'llama3.2',
        messages: [
            { role: 'system', content: settings.systemPrompt },
            { role: 'user', content: text }
        ]
    };

    if (!isV1) {
        bodyData.stream = false;
    }

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: headers,
        mode: 'cors',
        credentials: 'omit',
        body: JSON.stringify(bodyData)
    });

    if (!response.ok) {
        const errText = await response.text();
        if (response.status === 403) {
            throw new Error(`Ollama connection rejected. Host permissions might be missing or CORS is blocking the request. Check your local URL.`);
        }
        throw new Error(`Failed to call Ollama: ${response.status} ${errText}`);
    }

    const data = await response.json();
    if (isV1) {
        return data.choices[0].message.content.trim();
    } else {
        return data.message.content.trim();
    }
}

// Helper to parse complex error objects from APIs
async function handleApiError(response, providerName) {
    let errText = await response.text();
    try {
        const errJson = JSON.parse(errText);
        // Try to extract the most descriptive error message
        errText = errJson.error?.message || errJson.error || errJson.message || errJson.detail || errText;
        if (typeof errText === 'object') {
            errText = JSON.stringify(errText);
        }
    } catch (e) {
        // Not JSON, keep raw text
    }
    throw new Error(`${providerName} Error (${response.status}): ${errText}`);
}

// API Caller Functions
async function callOpenAI(text, settings) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${settings.apiKey}`
        },
        body: JSON.stringify({
            model: settings.ollamaModel || 'gpt-4o-mini',
            messages: [
                { role: 'system', content: settings.systemPrompt },
                { role: 'user', content: text }
            ]
        })
    });

    if (!response.ok) {
        await handleApiError(response, 'OpenAI');
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
}

async function callInception(text, settings) {
    const response = await fetch('https://api.inceptionlabs.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${settings.apiKey}`
        },
        body: JSON.stringify({
            model: settings.ollamaModel || 'mercury',
            messages: [
                { role: 'system', content: settings.systemPrompt },
                { role: 'user', content: text }
            ]
        })
    });

    if (!response.ok) {
        await handleApiError(response, 'Inception Labs');
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
}

async function callOpenRouter(text, settings) {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${settings.apiKey}`,
            'HTTP-Referer': 'https://boostmyprompt.extension', // Optional, for OpenRouter rankings
            'X-Title': 'Boost my prompT' // Optional, for OpenRouter rankings
        },
        body: JSON.stringify({
            model: settings.ollamaModel || 'openai/gpt-4o-mini',
            messages: [
                { role: 'system', content: settings.systemPrompt },
                { role: 'user', content: text }
            ]
        })
    });

    if (!response.ok) {
        await handleApiError(response, 'OpenRouter');
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
}

async function callGemini(text, settings) {
    let model = settings.ollamaModel || 'gemini-1.5-flash';
    if (model.startsWith('models/')) {
        model = model.replace('models/', '');
    }

    const payload = {
        contents: [{
            role: 'user',
            parts: [{ text: text }]
        }]
    };

    if (settings.systemPrompt && settings.systemPrompt.trim()) {
        payload.system_instruction = {
            parts: [{ text: settings.systemPrompt }]
        };
    }

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${settings.apiKey}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        await handleApiError(response, 'Gemini');
    }

    const data = await response.json();
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts) {
        throw new Error('Gemini did not return candidate text.');
    }
    return data.candidates[0].content.parts[0].text.trim();
}

async function callAnthropic(text, settings) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': settings.apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true' // Since service workers are technically a browser context for Anthropic
        },
        body: JSON.stringify({
            model: settings.ollamaModel || 'claude-3-5-haiku-20241022',
            max_tokens: 1024,
            system: settings.systemPrompt,
            messages: [
                { role: 'user', content: text }
            ]
        })
    });

    if (!response.ok) {
        await handleApiError(response, 'Anthropic');
    }

    const data = await response.json();
    return data.content[0].text.trim();
}

// --- T9Caveman Compression Logic ---

const STOPWORDS = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "lo", "al", "del",
  "a", "ante", "bajo", "cabe", "con", "contra", "de", "desde", "durante", "en", "entre", "hacia", "hasta", "mediante", "para", "por", "segun", "sin", "so", "sobre", "tras", "versus", "via",
  "y", "e", "ni", "o", "u", "pero", "aunque", "mas", "sino", "porque", "pues", "si", "como", "entonces", "ademas", "tambien", "tampoco", "incluso", "asi",
  "que", "quien", "cual", "cuales", "quienes", "me", "te", "se", "nos", "os", "le", "les", "mi", "tu", "su", "mis", "tus", "sus", "esto", "esta", "estos", "estas", "eso", "esa", "esos", "esas", "aquel", "aquella",
  "es", "son", "ser", "sea", "sean", "esta", "estan", "estar", "estoy", "estas", "ha", "han", "he", "has", "haber", "hacer", "hace", "hacen", "tener", "tiene", "tienen", "tengo", "puede", "pueden", "pueda", "puedan", "puedo", "poder", "debe", "deben", "debo", "quiero", "quiere", "quieren", "querer", "van", "va", "vamos", "voy", "ir", "puedes", "tienes",
  "muy", "mucho", "muchos", "mucha", "muchas", "poco", "pocos", "bastante", "demasiado", "solo", "solamente", "realmente", "basicamente", "luego", "despues", "antes", "ahora", "ya", "aqui", "alli", "alla", "donde", "cuando", "mientras", "siempre", "nunca", "jamas", "casi", "tal", "vez",
  "completo", "completa", "posible", "posibles", "propuesta", "definicion", "ejemplo", "favor"
]);

const PHRASES = {
  "por favor": "",
  "aplicacion movil": "app",
  "redes sociales": "redes",
  "base de datos": "bd",
  "inteligencia artificial": "ia",
  "paso a paso": "paso/paso",
  "modelo de negocio": "modelo negocio"
};

const WORDS_DICT = {
  "aplicacion": "app",
  "entrega": "delivery",
  "mensaje": "msj",
  "desarrollo": "dev",
  "informacion": "info",
  "configuracion": "config",
  "tecnologia": "tech",
  "marketing": "mkt",
  "profesional": "pro"
};

function removeAccents(str) {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function compressTokens(text) {
  if (!text || !text.trim()) return "";
  
  let result = removeAccents(text);
  
  for (const [phrase, replacement] of Object.entries(PHRASES)) {
    const regex = new RegExp(`\\b${phrase}\\b`, 'gi');
    result = result.replace(regex, replacement);
  }
  
  const parts = result.split(/([a-zA-Z]+)/);
  let transformedParts = [];
  
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (i % 2 === 0) {
      transformedParts.push(part);
      continue;
    }
    
    const lowerWord = part.toLowerCase();
    
    if (STOPWORDS.has(lowerWord)) {
      transformedParts.push("");
      continue;
    }
    
    if (WORDS_DICT.hasOwnProperty(lowerWord)) {
      transformedParts.push(WORDS_DICT[lowerWord]);
      continue;
    }
    
    transformedParts.push(part);
  }
  
  let finalResult = transformedParts.join("");
  
  finalResult = finalResult.replace(/ {2,}/g, ' ');
  finalResult = finalResult.replace(/\n {1,}/g, '\n');
  
  return finalResult.trim();
}
