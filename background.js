// background.js

chrome.runtime.onInstalled.addListener(() => {
  const defaultPhrases = {
    gm: [
      "GM",
      "GM ☕",
      "Good Morning",
      "GM fam",
      "Rise and Shine ☀️"
    ]
  };

  chrome.storage.local.get(['phrases'], (result) => {
    if (!result.phrases) {
      chrome.storage.local.set({ phrases: defaultPhrases }, () => {
        console.log("Default phrases initialized.");
      });
    }
  });
});
