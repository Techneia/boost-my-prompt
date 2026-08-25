document.addEventListener('DOMContentLoaded', () => {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) {
        const manifest = chrome.runtime.getManifest();
        if (manifest && manifest.version) {
            const versionEl = document.getElementById('app-version');
            if (versionEl) {
                versionEl.textContent = 'Version ' + manifest.version;
            }
        }
    }
});
