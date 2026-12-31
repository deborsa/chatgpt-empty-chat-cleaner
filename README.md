# ChatGPT Empty Chat Cleaner

A Violentmonkey and Tampermonkey userscript that finds empty ChatGPT conversations and asks before deleting them.

## Installation and use

1. Install Violentmonkey or Tampermonkey in your browser.
2. [Install the userscript from GitHub](https://raw.githubusercontent.com/deborsa/chatgpt-empty-chat-cleaner/main/chatgpt-empty-chat-cleaner.user.js) and reload ChatGPT.
3. Open your userscript manager's menu and select **Clean up empty chats**.
4. Review the count and confirm to permanently delete the eligible chats. Reload ChatGPT to refresh the chat list.

Enable script updates in your userscript manager to receive new versions from GitHub.

## Eligible chats and limitations

- The stored title must match `New chat` or `Neuer Chat` exactly, including capital letters and spacing.
- The script checks whether each candidate is empty and checks again immediately before deletion. It skips the currently open chat and recognized archived, project or custom GPT chats.
- The script uses undocumented ChatGPT endpoints with your current session. It sends no credentials to third parties. Internal API changes may break it.
- Cleanup stops on unexpected errors. Deletions are permanent. Avoid editing candidate chats in other tabs while cleanup runs.

## Version history

- **1.1.2** — English interface and exact matching of stored conversation titles.
- **1.1.1** — Enable automatic updates from GitHub.
- **1.1.0** — Replace the floating button with a userscript menu command and show progress in the browser console.
- **1.0.0** — Initial cleaner with a floating button.

## License

Licensed under the [MIT License](https://github.com/deborsa/chatgpt-empty-chat-cleaner/blob/main/LICENSE).
