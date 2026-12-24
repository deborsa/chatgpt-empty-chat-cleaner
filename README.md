# ChatGPT Empty Chat Cleaner

Violentmonkey / Tampermonkey userscript for removing empty ChatGPT conversations titled New Chat or Neuer Chat.

## Installation

1. Install Violentmonkey or Tampermonkey in your browser.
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
- The repository is public. [Install the userscript directly](https://raw.githubusercontent.com/deborsa/chatgpt-empty-chat-cleaner/main/chatgpt-empty-chat-cleaner.user.js). Version 1.1.1 and later include automatic update URLs. Enable updates in your userscript manager.

## Version history

- **1.1.1** — Enable automatic updates from GitHub.

- **1.1.0** — Replace floating button with Tampermonkey menu command; progress in browser console.
- **1.0.0** — Initial cleaner with floating button.

## License

Licensed under the [MIT License](LICENSE).
