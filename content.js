// content.js
console.log("GM Alex Extension Loaded");

const TOOLBAR_SELECTOR = '[data-testid="toolBar"]';
const TWEET_TEXTAREA_SELECTOR = '[data-testid="tweetTextarea_0"]';
const TWEET_SELECTOR = 'article[data-testid="tweet"]';
const REPLY_BUTTON_SELECTOR = '[data-testid="reply"]';
const SEND_BUTTON_SELECTOR = '[data-testid="tweetButton"]';

let processingFastGm = false;

function init() {
    const observer = new MutationObserver((mutations) => {
        // Check for tweets in feed
        checkForTweets();
        // Check for open composer toolbar (manual reply)
        checkForComposerToolbar();
    });

    observer.observe(document.body, { childList: true, subtree: true });
    checkForTweets();
    checkForComposerToolbar();
}

// --- Feed/Card Injection Logic ---

function checkForTweets() {
    const tweets = document.querySelectorAll(TWEET_SELECTOR);
    tweets.forEach(tweet => {
        // The action bar is usually a div with role="group"
        const actionBar = tweet.querySelector('[role="group"]');
        if (actionBar && !actionBar.querySelector('.gm-alex-card-container')) {
            injectCardButtons(actionBar, tweet);
        }
    });
}

function injectCardButtons(actionBar, tweet) {
    const container = document.createElement('div');
    container.className = 'gm-alex-card-container';

    // GM Button (Opens Reply)
    const gmBtn = document.createElement('button');
    gmBtn.className = 'gm-alex-card-btn';
    gmBtn.innerHTML = 'GM';
    gmBtn.title = 'Open Reply';
    gmBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const replyBtn = tweet.querySelector(REPLY_BUTTON_SELECTOR);
        if (replyBtn) replyBtn.click();
    };

    // Fast GM Button (Auto send)
    const fastGmBtn = document.createElement('button');
    fastGmBtn.className = 'gm-alex-card-btn gm-fast-btn';
    fastGmBtn.innerHTML = '<span style="font-size: 18px;">⚡</span>'; // Larger icon, wrapped
    fastGmBtn.title = 'Fast GM (Random & Send)';
    fastGmBtn.onclick = (e) => handleFastGm(e, tweet);

    container.appendChild(gmBtn);
    container.appendChild(fastGmBtn);

    // Append to the action bar
    actionBar.appendChild(container);
}

// --- Fast GM Logic ---

// --- Fast GM Logic ---

// --- Fast GM Logic ---

async function handleFastGm(e, tweet) {
    e.preventDefault();
    e.stopPropagation();

    if (processingFastGm) return;
    processingFastGm = true;

    const replyBtn = tweet.querySelector(REPLY_BUTTON_SELECTOR);
    // If we are already in a focused reply context (e.g. user manually opened reply), we might not need to click replyBtn if text area is visible?
    // But the logic here assumes we are clicking the card button. 
    // Let's stick to the flow: click reply -> wait for focus -> type.

    if (!replyBtn) {
        processingFastGm = false;
        return;
    }

    const phrase = await getRandomGmPhrase();
    if (!phrase) {
        alert("No GM phrases set!");
        processingFastGm = false;
        return;
    }

    replyBtn.click();

    const maxAttempts = 50;
    let attempts = 0;

    const interval = setInterval(() => {
        attempts++;

        const activeEl = document.activeElement;
        const isContentEditable = activeEl && activeEl.getAttribute('contenteditable') === 'true';

        if (isContentEditable) {
            clearInterval(interval);

            const textArea = activeEl;

            const composerContainer = textArea.closest('[data-testid="toolBar"]')?.parentElement || textArea.closest('div[role="group"]')?.parentElement || textArea.parentElement.parentElement.parentElement;
            const sendBtn = composerContainer ? composerContainer.querySelector(SEND_BUTTON_SELECTOR) : document.querySelector(SEND_BUTTON_SELECTOR);

            if (sendBtn) {
                const formattedPhrase = formatPhrase(phrase, tweet);

                // OVERWRITE MODE: Select all text to replace existing content (prevents dupes on double click)
                document.execCommand('selectAll', false, null);

                // Execute insertion
                const success = document.execCommand('insertText', false, formattedPhrase);

                if (!success) {
                    // Fallback: Dispatch input event
                    const textEvent = new InputEvent('textInput', {
                        data: formattedPhrase,
                        bubbles: true,
                        cancelable: true,
                        view: window,
                    });
                    textArea.dispatchEvent(textEvent);
                }

                // Signal React
                textArea.dispatchEvent(new Event('input', { bubbles: true }));
                textArea.dispatchEvent(new Event('change', { bubbles: true }));

                // Wait for button enable
                let sendAttempts = 0;
                const sendInterval = setInterval(() => {
                    sendAttempts++;
                    if (!sendBtn.disabled) {
                        clearInterval(sendInterval);
                        sendBtn.click();
                        processingFastGm = false;
                    } else {
                        textArea.dispatchEvent(new Event('input', { bubbles: true }));
                        if (sendAttempts > 20) {
                            clearInterval(sendInterval);
                            console.warn("Send button never enabled.");
                            processingFastGm = false;
                        }
                    }
                }, 100);
            } else {
                console.warn("Could not find Send button for active composer.");
                processingFastGm = false;
            }

        } else if (attempts >= maxAttempts) {
            clearInterval(interval);
            processingFastGm = false;
            console.warn("Fast GM timed out waiting for focus");
        }
    }, 100);
}

// --- Fast GM Logic: Random & Unique Selection ---

function getRandomGmPhrase() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['phrases', 'availableGmPhrases'], (result) => {
            const allPhrases = (result.phrases && result.phrases.gm && result.phrases.gm.length > 0)
                ? result.phrases.gm
                : ["GM"]; // Fallback if empty

            let available = result.availableGmPhrases || [];

            // If no available phrases left (or first run), refill the bag
            if (available.length === 0) {
                // Refill with all current phrases
                available = [...allPhrases];
            }

            // Filter out any phrases that might have been deleted from settings but are still in available
            // (Optional, but good for consistency)
            available = available.filter(p => allPhrases.includes(p));

            // If filter made it empty (e.g. all available were deleted), refill again
            if (available.length === 0) {
                available = [...allPhrases];
            }

            // Pick a random index
            const randomIndex = Math.floor(Math.random() * available.length);
            const pickedPhrase = available[randomIndex];

            // Remove used phrase from available pool
            available.splice(randomIndex, 1);

            // Save updated pool
            chrome.storage.local.set({ availableGmPhrases: available }, () => {
                resolve(pickedPhrase);
            });
        });
    });
}

// --- Toolbar/Composer Logic (Existing v1) ---

// --- Toolbar/Composer Logic (Existing v1) ---

function checkForComposerToolbar() {
    const toolbars = document.querySelectorAll(TOOLBAR_SELECTOR);
    toolbars.forEach(toolbar => {
        // Restrict injection to Reply contexts only:
        // 1. Inside a Modal (Reply Popup) -> [role="dialog"]
        // 2. Inside an Article (Inline Reply in Tweet Detail) -> article
        // This excludes the main "What's happening?" composer at the top of the feed.
        const isReplyContext = toolbar.closest('[role="dialog"]') || toolbar.closest('article');

        if (isReplyContext && !toolbar.querySelector('.gm-alex-container') && !processingFastGm) {
            injectComposerButtons(toolbar);
        }
    });
}

function injectComposerButtons(toolbar) {
    const container = document.createElement('div');
    container.className = 'gm-alex-container';

    // GM Button Group
    const gmBtnWrapper = document.createElement('div');
    gmBtnWrapper.className = 'gm-alex-btn-wrapper';

    const gmBtn = document.createElement('button');
    gmBtn.className = 'gm-alex-btn';
    gmBtn.innerHTML = 'GM <span class="gm-chevron">▼</span>';
    gmBtn.addEventListener('click', (e) => toggleGmMenu(e, gmBtnWrapper));

    gmBtnWrapper.appendChild(gmBtn);

    // Keep Fast GM in composer too (optional, but good for manual workflow)
    const fastGmBtn = document.createElement('button');
    fastGmBtn.className = 'gm-alex-btn gm-alex-btn-fast';
    fastGmBtn.innerHTML = '<span>⚡ Fast GM</span>';
    fastGmBtn.title = "Fast Insert";
    fastGmBtn.addEventListener('click', doComposerFastInsert);

    container.appendChild(gmBtnWrapper);
    container.appendChild(fastGmBtn);

    const rightMostElement = toolbar.lastElementChild;
    if (rightMostElement) {
        toolbar.insertBefore(container, rightMostElement);
    } else {
        toolbar.appendChild(container);
    }
}

// ... Menu Toggle Logic ...
// ... Menu Toggle Logic ...
// ... Menu Toggle Logic ...
function toggleGmMenu(event, wrapper) {
    event.preventDefault();
    event.stopPropagation();

    // Ensure wrapper is positioned for absolute child
    wrapper.style.position = 'relative';

    let popup = wrapper.querySelector('.gm-alex-popup');

    // Toggle logic if exists
    if (popup && popup.style.display === 'block') {
        popup.style.display = 'none';
        return;
    }

    // Create if doesn't exist
    if (!popup) {
        popup = document.createElement('div');
        popup.className = 'gm-alex-popup';
        // Force high z-index inline just in case
        popup.style.zIndex = '99999';
        wrapper.appendChild(popup);

        // Prevent clicks inside popup from closing it immediately
        popup.addEventListener('click', (e) => e.stopPropagation());
    }

    // Show and Refresh
    popup.style.display = 'block';

    // Refresh phrases
    refreshPhrasesAndShow(popup);

    // Click outside to close
    const closeMenu = (e) => {
        // If click is NOT inside wrapper/popup
        if (!wrapper.contains(e.target)) {
            popup.style.display = 'none';
            document.removeEventListener('click', closeMenu);
        }
    };

    // Delay adding listener to avoid catching the current click
    setTimeout(() => document.addEventListener('click', closeMenu), 50);
}

function refreshPhrasesAndShow(popup) {
    popup.innerHTML = '';

    chrome.storage.local.get(['phrases'], (result) => {
        // Fallback default phrases if storage is completely empty or structure is wrong
        const defaultGm = [
            "Gm {name}!", "Gmabs {name}!", "Gm {name} have a good {day}!", "Gm legend!", "Gmabs legend!",
            "Gm bro!", "Gmabs bro!", "Gm mate!", "Gmabs mate!",
            "Gm {name} have an amazing {day}!"
        ];

        let gmPhrases = defaultGm;

        if (result.phrases && result.phrases.gm && Array.isArray(result.phrases.gm)) {
            gmPhrases = result.phrases.gm;
        }

        if (gmPhrases.length > 0) {
            // Optional Header
            // addHeader(popup, '☀ GM'); 
            gmPhrases.forEach(text => {
                popup.appendChild(createPhraseItem(text, popup));
            });
        } else {
            const empty = document.createElement('div');
            empty.className = 'gm-alex-phrase-item';
            empty.style.cursor = 'default';
            empty.innerText = 'No phrases available';
            popup.appendChild(empty);
        }
    });
}

function addHeader(popup, text) {
    const header = document.createElement('div');
    header.className = 'gm-alex-header';
    header.textContent = text;
    popup.appendChild(header);
}

function createPhraseItem(text, popup) {
    const item = document.createElement('div');
    item.className = 'gm-alex-phrase-item';
    item.textContent = text;
    item.addEventListener('click', () => {
        insertTextIntoActive(text);
        popup.style.display = 'none';
    });
    return item;
}


function doComposerFastInsert(event) {
    event.preventDefault();
    // Determine context from event target
    const btn = event.target.closest('button');
    const toolbar = btn ? btn.closest('[data-testid="toolBar"]') : null;
    const context = toolbar ? (toolbar.closest('article') || document.querySelector('[role="dialog"]')) : null;

    getRandomGmPhrase().then(phrase => {
        // Find buffer again cleanly
        const activeEl = document.activeElement;
        let target = activeEl;
        // If button clicked, focus might be lost or on button? Twitter usually keeps editor focused or we need to find it.
        if (!target || target.getAttribute('contenteditable') !== 'true') {
            // Try to find the editor relative to toolbar
            if (toolbar) {
                // The editor is usually a sibling of the toolbar container in the hierarchy
                // This is tricky. Let's fallback to global selector but prioritize active.
                target = document.querySelector(TWEET_TEXTAREA_SELECTOR);
            }
        }

        if (target && phrase) {
            const formattedText = formatPhrase(phrase, context);
            // Always overwrite for Fast GM button in toolbar too
            insertTextIntoElement(target, formattedText, true);
        }
    });
}

// Shared Insertion Logic
function insertTextIntoElement(target, text, overwrite = false) {
    target.focus();

    if (overwrite) {
        document.execCommand('selectAll', false, null);
    }

    // Try execCommand first as it's most robust for ContentEditable
    const success = document.execCommand('insertText', false, text);
    if (!success) {
        // Fallback events
        const textEvent = new InputEvent('textInput', {
            data: text,
            bubbles: true,
            cancelable: true,
            view: window,
        });
        target.dispatchEvent(textEvent);
    }
    // Ensure input event fires to trigger UI updates (enable send button)
    target.dispatchEvent(new Event('input', { bubbles: true }));
}

function insertTextIntoActive(text, contextElement = null) {
    const activeElement = document.activeElement;
    let target = activeElement;
    if (!target || target.getAttribute('contenteditable') !== 'true') {
        target = document.querySelector(TWEET_TEXTAREA_SELECTOR);
    }

    if (target) {
        // If no explicit context passed, try to deduce it from the toolbar location
        if (!contextElement) {
            // If we are in a reply modal/inline context, we might find the parent tweet
            // The toolbar -> container -> ... 
            // Best guess: look for the closest "article" if inside one (inline reply)
            // For modals, it's harder to link back to the source tweet without scraping the "Replying to" header
            const toolbar = target.closest('[data-testid="toolBar"]') || document.querySelector(TOOLBAR_SELECTOR);
            if (toolbar) {
                contextElement = toolbar.closest('article') || document.querySelector('[role="dialog"]');
            }
        }

        const formattedText = formatPhrase(text, contextElement);
        insertTextIntoElement(target, formattedText);
    }
}

// --- Placeholder Replacement Logic ---

function formatPhrase(phrase, contextElement) {
    let formatted = phrase;

    // 1. Replace {day}
    if (formatted.includes('{day}')) {
        const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
        formatted = formatted.replace(/{day}/g, day);
    }

    // 2. Replace {name}
    if (formatted.includes('{name}')) {
        const name = getUsernameFromContext(contextElement);
        formatted = formatted.replace(/{name}/g, name);
    }

    return formatted;
}

function getUsernameFromContext(context) {
    if (!context) return "";

    // Specific check for Modal header "Replying to @..." if User-Name is missing
    if (context.getAttribute('role') === 'dialog') {
        const replyingToText = context.querySelector('div[id*="accessible-list-"] span');
        // If User-Name exists, we prefer that (Display Name).
        // If not, we might be forced to use handle or nothing.
    }

    // Universal check for User-Name (works in Card and most Modals)
    const userInfo = context.querySelector('[data-testid="User-Name"]');
    if (userInfo) {
        const walkers = document.createTreeWalker(userInfo, NodeFilter.SHOW_TEXT, null, false);
        let node;
        while (node = walkers.nextNode()) {
            const text = node.textContent.trim();
            if (!text) continue;
            if (text === '·') continue;
            if (text.startsWith('@')) continue;
            // Additional check: Twitter sometimes puts the handle in a span that doesn't start with @ in visible text but has a class?
            // But based on user feedback, the handle IS @Handle.
            // If the user name is "Dave", it won't start with @.
            return text;
        }
    }

    return "";
}

// Update handlers to use formatPhrase logic
// handleFastGm already calls insertTextIntoElement -> Need to format BEFORE calling it logic there? 
// Actually handleFastGm calls insertTextIntoElement directly. Let's fix that too.

init();
