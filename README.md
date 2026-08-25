# Boost my prompT ✨

**Boost my prompT** is a powerful browser extension designed to instantly improve your AI prompts using a "Magic Wand" integrated directly into your favorite AI chat interfaces. It leverages various AI providers (OpenAI, Gemini, Anthropic, Ollama, etc.) to refine and expand your prompts for better results.

## 🚀 Features

-   **Magic Wand Injection**: Seamlessly adds an "Improve" button (wand icon) to the input area of supported AI platforms.
-   **Token Compressor (Scissors)**: Local token compression (*T9Caveman* / Dense Spanish) to reduce token count without changing meaning.
-   **Universal Setup (Picker Mode)**: Interactively configure the wand and buttons container on any custom AI web app.
-   **Visual Progress**: A beautiful SVG progress ring gives real-time feedback while the prompt is being processed.
-   **Multi-Provider Support**: Choose from a wide range of cloud-based APIs (OpenAI, Gemini, Anthropic, Inception Labs, OpenRouter) or run models locally via Ollama.
-   **Customizable System Prompt**: Control precisely how the AI refines your prompts through the extension settings.
-   **Dark/Light Mode Support**: The wand button is styled to match the target site's aesthetic.

## 🌐 Supported Sites

The extension works natively or with the interactive picker on:
-   ChatGPT (chatgpt.com)
-   Google Gemini (gemini.google.com)
-   Google AI Studio (aistudio.google.com)
-   Anthropic Claude (claude.ai)
-   xAI Grok (grok.com)
-   Mistral AI (chat.mistral.ai)
-   Lumo (lumo.proton.me)
-   Lovable.dev
-   Replit & *.replit.com
-   Any custom site via the built-in 2-step Picker

## 🛠️ AI Providers

Configure your preferred backend in the extension popup:
-   **OpenAI** (GPT-4o, GPT-4o-mini, etc.)
-   **Google Gemini** (Gemini 1.5 Pro/Flash)
-   **Anthropic** (Claude 3.5 Sonnet, Haiku, etc.)
-   **Inception Labs** (Mercury models)
-   **OpenRouter** (Access to almost any model)
-   **Ollama (Local/Remote)**: Run your own models like Llama 3 or Mistral privately.
-   **Local Compressor**: Zero-API instant token compression.

## ⚙️ Technical Details

### Architecture
-   **Manifest V3**: Built using the latest Chrome extension standards for security and performance.
-   **Content Scripts**: Dynamic injection using `MutationObserver` with debounce to ensure buttons persist in complex Single Page Applications (SPAs).
-   **Background Service Worker**: Handles all API communication asynchronously to prevent blocking the UI.
-   **Storage API**: Persists your API keys and provider preferences securely in `chrome.storage.local`.
-   **Package Manager**: `pnpm` exclusively enforced for dependency integrity and security.

### File Structure
-   `manifest.json`: Extension configuration and permissions (v1.3.0).
-   `content.js`: Main logic for UI injection, picker mode and interaction.
-   `content.css`: Styles for the wand button, compressor and progress animations.
-   `background.js`: Orchestrator for AI API calls and token compression algorithm.
-   `popup.html/js/css`: User settings interface.
-   `default_system_prompt.md`: The base instruction set for prompt improvement.
-   `rules.json`: Network routing rules.

## 🔧 Installation & Development

1.  Clone this repository.
2.  Install dependencies (if applicable):
    ```bash
    pnpm install
    ```
3.  Open Chrome and navigate to `chrome://extensions/`.
4.  Enable **Developer mode** (top right).
5.  Click **Load unpacked** and select the `boost-my-prompt` directory.
6.  Click the extension icon to configure your API keys or setup custom sites.

## 📄 License

MIT License.
