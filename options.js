// options.js

const defaultPhrases = {
    gm: [
        "Gm {name}!",
        "Gmabs {name}!",
        "Gm {name} have a good {day}!",
        "Gm legend!",
        "Gmabs legend!",
        "Gm bro!",
        "Gmabs bro!",
        "Gm mate!",
        "Gmabs mate!",
        "Gm {name} have an amazing {day}!"
    ]
};

function loadPhrases() {
    chrome.storage.local.get(['phrases', 'settingsVersion'], (result) => {
        let phrases = result.phrases || { gm: [] };
        const currentVersion = result.settingsVersion || 0;
        const TARGET_VERSION = 3; // Update to remove specific phrase

        // Force update if version is old
        if (currentVersion < TARGET_VERSION) {
            console.log("Forcing update to new phrase list (v" + TARGET_VERSION + ")");
            phrases.gm = defaultPhrases.gm; // Overwrite

            chrome.storage.local.set({
                phrases: phrases,
                settingsVersion: TARGET_VERSION
            }, () => {
                renderList('gm-list', phrases.gm, 'gm');
            });
        } else {
            renderList('gm-list', phrases.gm, 'gm');
        }
    });
}

function renderList(elementId, items, type) {
    const list = document.getElementById(elementId);
    list.innerHTML = '';
    items.forEach((phrase, index) => {
        const li = document.createElement('li');
        li.className = 'phrase-item';

        const span = document.createElement('span');
        span.textContent = phrase;

        const removeBtn = document.createElement('span');
        removeBtn.className = 'remove-btn';
        removeBtn.textContent = '✕';
        removeBtn.onclick = () => removePhrase(type, index);

        li.appendChild(span);
        li.appendChild(removeBtn);
        list.appendChild(li);
    });
}

function addPhrase(type) {
    const inputId = type === 'gm' ? 'new-gm' : 'new-gn';
    const input = document.getElementById(inputId);
    const startPhrase = input.value.trim();

    if (!startPhrase) return;

    chrome.storage.local.get(['phrases'], (result) => {
        const phrases = result.phrases || defaultPhrases;
        phrases[type].push(startPhrase);
        chrome.storage.local.set({ phrases }, () => {
            input.value = '';
            loadPhrases();
        });
    });
}

function removePhrase(type, index) {
    chrome.storage.local.get(['phrases'], (result) => {
        const phrases = result.phrases || defaultPhrases;
        phrases[type].splice(index, 1);
        chrome.storage.local.set({ phrases }, () => {
            loadPhrases();
        });
    });
}

document.getElementById('add-gm-btn').addEventListener('click', () => addPhrase('gm'));

document.addEventListener('DOMContentLoaded', loadPhrases);
