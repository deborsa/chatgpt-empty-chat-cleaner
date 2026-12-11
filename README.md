# ChatGPT Empty Chat Cleaner

Tampermonkey userscript for removing empty ChatGPT conversations titled New Chat or Neuer Chat.

## Installation

1. Install Tampermonkey in your browser.
2. Open `chatgpt-empty-chat-cleaner.user.js` in this repository and copy its raw source into a new Tampermonkey script (or replace the existing version).
3. Save and reload chatgpt.com.
4. Open the Tampermonkey extension menu and select **Leere Chats bereinigen**.
5. Review the count and confirm deletion. Reload the page afterward.

## Safety and limitations

- Checks conversation contents, not just titles, and checks again before deletion.
- Skips the currently open conversation and recognized archived or project conversations.
- Stops on unexpected API errors. Deletions already performed cannot be undone by this script.
- Uses undocumented ChatGPT endpoints and the current browser session. No credentials are embedded or sent to third parties.
- Internal API changes may break the script. Avoid editing candidate chats in other tabs while cleaning.
- This repository is private; updates must be installed manually unless authenticated update delivery is configured.

## Version history

- **1.1.0** — Replace floating button with Tampermonkey menu command; progress in browser console.
- **1.0.0** — Initial cleaner with floating button.
