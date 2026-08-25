document.addEventListener('DOMContentLoaded', () => {
    const setupWandBtn = document.getElementById('setup-wand-btn');
    const savedSitesGroup = document.getElementById('saved-sites-group');
    const savedSitesList = document.getElementById('saved-sites-list');
    const toggleInput = document.getElementById('extension-toggle');
    const providerSelect = document.getElementById('provider');
    const apiKeyGroup = document.getElementById('api-key-group');
    const apiKeyInput = document.getElementById('api-key');
    const ollamaUrlGroup = document.getElementById('ollama-url-group');
    const ollamaUrlInput = document.getElementById('ollama-url');
    const ollamaModelGroup = document.getElementById('ollama-model-group');
    const ollamaModelInput = document.getElementById('ollama-model');
    const modelDataList = document.getElementById('model-list');
    const fetchModelsBtn = document.getElementById('fetch-ollama-models-btn');
    const ollamaFetchStatus = document.getElementById('ollama-fetch-status');
    const saveBtn = document.getElementById('save-btn');
    const statusDiv = document.getElementById('status');

    // Navigation handling
    const mainScreen = document.getElementById('main-screen');
    const settingsScreen = document.getElementById('settings-screen');
    const openSettingsBtn = document.getElementById('open-settings-btn');
    const backToMainBtn = document.getElementById('back-to-main-btn');

    openSettingsBtn.addEventListener('click', () => {
        mainScreen.style.display = 'none';
        settingsScreen.style.display = 'block';
    });

    backToMainBtn.addEventListener('click', () => {
        settingsScreen.style.display = 'none';
        mainScreen.style.display = 'block';
    });

    let currentApiKeys = {};
    let currentProviderUrls = {};
    let currentProviderModels = {};
    let allModels = [];

    // Load saved options
    chrome.storage.local.get(
        {
            enabled: true,
            provider: 'openai',
            apiKeys: {},
            providerUrls: { 'ollama-local': 'http://localhost:11434' },
            providerModels: {},
            savedSites: {}
        },
        (items) => {
            currentApiKeys = items.apiKeys || {};
            currentProviderUrls = items.providerUrls || { 'ollama-local': 'http://localhost:11434' };
            currentProviderModels = items.providerModels || {};
            let savedSites = items.savedSites || {};

            function renderSavedSites() {
                savedSitesList.innerHTML = '';
                const domains = Object.keys(savedSites);
                if (domains.length > 0) {
                    savedSitesGroup.style.display = 'block';
                    domains.forEach(domain => {
                        const li = document.createElement('li');
                        li.style.display = 'flex';
                        li.style.justifyContent = 'space-between';
                        li.style.alignItems = 'center';
                        li.style.marginBottom = '5px';
                        
                        const textSpan = document.createElement('span');
                        textSpan.textContent = domain;
                        
                        const removeBtn = document.createElement('button');
                        removeBtn.textContent = '✖';
                        removeBtn.style.padding = '2px 5px';
                        removeBtn.style.background = 'transparent';
                        removeBtn.style.color = '#ef4444';
                        removeBtn.style.border = 'none';
                        removeBtn.style.cursor = 'pointer';
                        
                        removeBtn.addEventListener('click', () => {
                            delete savedSites[domain];
                            chrome.storage.local.set({ savedSites }, renderSavedSites);
                        });
                        
                        li.appendChild(textSpan);
                        li.appendChild(removeBtn);
                        savedSitesList.appendChild(li);
                    });
                } else {
                    savedSitesGroup.style.display = 'none';
                }
            }
            renderSavedSites();

            toggleInput.checked = items.enabled;
            providerSelect.value = items.provider;

            const provider = items.provider;
            apiKeyInput.value = currentApiKeys[provider] || '';
            ollamaUrlInput.value = currentProviderUrls[provider] || '';

            const savedModel = currentProviderModels[provider] || '';
            if (savedModel) {
                const opt = document.createElement('option');
                opt.value = savedModel;
                modelDataList.appendChild(opt);
                ollamaModelInput.value = savedModel;
            }

            updateUIForProvider();
        }
    );

    // Update UI when provider changes
    providerSelect.addEventListener('change', () => {
        const provider = providerSelect.value;
        // Preset default URL when switching to local if it's currently empty or remote
        if (provider === 'ollama-local' && !currentProviderUrls['ollama-local']) {
            currentProviderUrls['ollama-local'] = 'http://localhost:11434';
        }

        apiKeyInput.value = currentApiKeys[provider] || '';
        ollamaUrlInput.value = currentProviderUrls[provider] || '';
        allModels = [];

        modelDataList.innerHTML = '';
        const savedModel = currentProviderModels[provider] || '';
        if (savedModel) {
            const opt = document.createElement('option');
            opt.value = savedModel;
            modelDataList.appendChild(opt);
        }
        ollamaModelInput.value = savedModel;

        updateUIForProvider();
    });

    function updateUIForProvider() {
        const provider = providerSelect.value;
        apiKeyGroup.style.display = 'flex';
        ollamaModelGroup.style.display = 'flex';

        if (provider === 'ollama-local' || provider === 'ollama-remote') {
            ollamaUrlGroup.style.display = 'flex';
        } else {
            ollamaUrlGroup.style.display = 'none';
        }
    }

    // Fetch Models
    fetchModelsBtn.addEventListener('click', async () => {
        const provider = providerSelect.value;
        const apiKey = apiKeyInput.value.trim();

        let endpoint = '';
        let headers = {
            'Authorization': `Bearer ${apiKey}`
        };

        if (provider === 'openai') {
            if (!apiKey) return ollamaFetchStatus.textContent = 'API Key required.';
            endpoint = 'https://api.openai.com/v1/models';
        } else if (provider === 'inception') {
            if (!apiKey) return ollamaFetchStatus.textContent = 'API Key required.';
            endpoint = 'https://api.inceptionlabs.ai/v1/models';
        } else if (provider === 'openrouter') {
            if (!apiKey) return ollamaFetchStatus.textContent = 'API Key required.';
            endpoint = 'https://openrouter.ai/api/v1/models';
        } else if (provider === 'gemini') {
            if (!apiKey) return ollamaFetchStatus.textContent = 'API Key required.';
            // Gemini doesn't have a standard /models endpoint with Bearer auth easily callable from client
            // We'll mock the most common ones for UI purposes if actual fetching isn't supported smoothly
            endpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
            delete headers['Authorization']; // Gemini uses query param
        } else if (provider === 'anthropic') {
            if (!apiKey) return ollamaFetchStatus.textContent = 'API Key required.';
            // Anthropic doesn't have a standard /models endpoint. Mocking common ones.
            const anthropicModels = ['claude-3-5-sonnet-20240620', 'claude-3-opus-20240229', 'claude-3-haiku-20240307'];
            allModels = [...anthropicModels];
            modelDataList.innerHTML = '';
            anthropicModels.forEach(m => {
                const opt = document.createElement('option');
                opt.value = m;
                modelDataList.appendChild(opt);
            });
            return ollamaFetchStatus.textContent = 'Loaded common Anthropic models.';
        } else if (provider === 'ollama-local' || provider === 'ollama-remote') {
            let baseUrl = ollamaUrlInput.value.trim();
            if (!baseUrl) return ollamaFetchStatus.textContent = 'Ollama URL required.';
            if (baseUrl.endsWith('/')) baseUrl = baseUrl.slice(0, -1);

            const isV1 = baseUrl.endsWith('/v1');
            endpoint = isV1 ? `${baseUrl}/models` : `${baseUrl}/api/tags`;
        }

        ollamaFetchStatus.textContent = 'Fetching models...';
        fetchModelsBtn.disabled = true;

        try {
            const response = await fetch(endpoint, {
                headers,
                mode: 'cors',
                credentials: 'omit'
            });
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();

            const previousModel = ollamaModelInput.value;
            modelDataList.innerHTML = '';

            let modelsArray = [];

            if (provider === 'gemini') {
                modelsArray = (data.models || [])
                    .filter(m =>
                        m.supportedGenerationMethods &&
                        m.supportedGenerationMethods.includes('generateContent') &&
                        !m.name.toLowerCase().includes('vision') &&
                        !m.name.toLowerCase().includes('embedding') &&
                        !m.name.toLowerCase().includes('aqa') &&
                        !m.name.toLowerCase().includes('image') &&
                        !m.name.toLowerCase().includes('tts') &&
                        !m.name.toLowerCase().includes('audio') &&
                        !m.name.toLowerCase().includes('video')
                    )
                    .map(m => m.name.replace('models/', ''));
            } else if (provider.startsWith('ollama') && !endpoint.includes('/v1/models')) {
                modelsArray = (data.models || []).map(m => m.name);
            } else {
                // OpenAI, Inception, OpenRouter, Ollama /v1
                modelsArray = (data.data || []).map(m => m.id);
            }

            // Exclude non-generative, moderation and embedding models
            modelsArray = modelsArray.filter(m => {
                const lower = m.toLowerCase();
                return !lower.includes('guard') &&
                       !lower.includes('moderation') &&
                       !lower.includes('embed') &&
                       !lower.includes('whisper') &&
                       !lower.includes('dall-e') &&
                       !lower.includes('tts');
            });

            if (modelsArray.length > 0) {
                allModels = [...modelsArray];
                modelsArray.forEach(modelId => {
                    const opt = document.createElement('option');
                    opt.value = modelId;
                    modelDataList.appendChild(opt);
                });
                ollamaFetchStatus.textContent = `Found ${modelsArray.length} models.`;
            } else {
                ollamaFetchStatus.textContent = 'No models found.';
            }

            if (previousModel && modelsArray.includes(previousModel)) {
                ollamaModelInput.value = previousModel;
            }

            saveSettings(); // auto-save the newly loaded or retained model
        } catch (e) {
            ollamaFetchStatus.textContent = `Error: ${e.message}`;
            console.error('Fetch models error:', e);
        } finally {
            fetchModelsBtn.disabled = false;
        }
    });

    // Save options functionality
    const saveSettings = () => {
        const enabled = toggleInput.checked;
        const provider = providerSelect.value;

        currentApiKeys[provider] = apiKeyInput.value.trim();

        let urlClean = ollamaUrlInput.value.trim();
        if (urlClean && urlClean.endsWith('/')) {
            urlClean = urlClean.slice(0, -1);
        }
        currentProviderUrls[provider] = urlClean;
        currentProviderModels[provider] = ollamaModelInput.value;

        chrome.storage.local.set(
            {
                enabled: enabled,
                provider: provider,
                apiKeys: currentApiKeys,
                providerUrls: currentProviderUrls,
                providerModels: currentProviderModels
            },
            () => {
                statusDiv.textContent = 'Settings saved!';
                setTimeout(() => {
                    statusDiv.textContent = '';
                }, 2000);
            }
        );
    };

    saveBtn.addEventListener('click', saveSettings);

    // Auto-save on any change
    [toggleInput, providerSelect, apiKeyInput, ollamaUrlInput, ollamaModelInput].forEach(input => {
        input.addEventListener('change', saveSettings);
        if (input.type === 'text' || input.tagName === 'TEXTAREA') {
            input.addEventListener('input', saveSettings);
        }
    });

    setupWandBtn.addEventListener('click', () => {
        chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
            if (tabs[0]) {
                chrome.tabs.sendMessage(tabs[0].id, {action: 'START_PICKER_MODE'}, () => {
                    // Prevent closing if there was an error injecting (like being on chrome://extensions)
                    if (chrome.runtime.lastError) {
                        statusDiv.textContent = 'Cannot wand this page (Must be a normal website).';
                        statusDiv.style.color = '#ef4444';
                        setTimeout(() => { statusDiv.textContent = ''; statusDiv.style.color = ''; }, 3000);
                        return;
                    }
                    window.close();
                });
            }
        });
    });
});
