// ==UserScript==
// @name         ChatGPT Empty Chat Cleaner
// @namespace    local.chatgpt.cleanup
// @version      1.1.2
// @updateURL    https://raw.githubusercontent.com/deborsa/chatgpt-empty-chat-cleaner/main/chatgpt-empty-chat-cleaner.user.js
// @downloadURL  https://raw.githubusercontent.com/deborsa/chatgpt-empty-chat-cleaner/main/chatgpt-empty-chat-cleaner.user.js
// @description  Finds empty ChatGPT conversations and deletes them after confirmation.
// @match        https://chatgpt.com/*
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @license     MIT
// ==/UserScript==
/*
MIT License

Copyright (c) 2026 Boris Sachsenberg

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
associated documentation files (the "Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial
portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO
EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
(() => {
  'use strict';
  if (window.top !== window.self) return;
  const titles = new Set(['New chat', 'Neuer Chat']);
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let busy = false;
  async function api(path, token, options = {}) {
    const r = await fetch('/backend-api/' + path, {
      ...options, credentials: 'same-origin',
      headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...options.headers}
    });
    if (!r.ok) throw new Error(`HTTP ${r.status} (${path})`);
    return r.status === 204 ? null : r.json();
  }
  // Fail closed: only a root placeholder and/or an empty hidden system node.
  function empty(c) {
    if (!c || !c.mapping || typeof c.mapping !== 'object' || Array.isArray(c.mapping)) return false;
    const nodes = Object.entries(c.mapping);
    if (!nodes.length || !c.current_node || !Object.hasOwn(c.mapping, c.current_node)) return false;
    let roots = 0;
    for (const [id, n] of nodes) {
      if (!n || n.id !== id || !Array.isArray(n.children)) return false;
      if (n.parent == null) roots++; else if (!Object.hasOwn(c.mapping, n.parent)) return false;
      if (n.children.some(k => !Object.hasOwn(c.mapping, k) || c.mapping[k].parent !== id)) return false;
      if (n.message === null && n.parent == null) continue;
      const m = n.message;
      if (!m || m.author?.role !== 'system' || m.metadata?.is_visually_hidden_from_conversation !== true) return false;
      if (m.content?.content_type !== 'text' || !Array.isArray(m.content.parts) || !m.content.parts.every(p => typeof p === 'string' && !p.trim())) return false;
      if (m.metadata?.attachments?.length || m.metadata?.asset_pointer) return false;
    }
    return roots === 1;
  }
  async function cleanup() {
    if (busy) return;
    busy = true;
    let deleted = 0, skipped = 0;
    try {
      const session = await fetch('/api/auth/session', {credentials:'same-origin'});
      if (!session.ok) throw new Error('ChatGPT session unavailable');
      const token = (await session.json()).accessToken;
      if (!token) throw new Error('No session token available');
      const candidates = new Map();
      let offset = 0;
      const seen = new Set();
      while (true) {
        console.info(`Scanning chats (${offset}) …`);
        const page = await api(`conversations?offset=${offset}&limit=100&order=updated`, token);
        if (!Array.isArray(page?.items)) throw new Error('Unexpected conversation list format');
        if (!page.items.length) break;
        for (const c of page.items) {
          if (!uuid.test(c.id) || seen.has(c.id)) throw new Error('The conversation list changed or has an unexpected format');
          seen.add(c.id);
          if (titles.has(c.title) && !c.is_archived && !c.gizmo_id && !c.project_id) candidates.set(c.id, c);
        }
        offset += page.items.length;
        if (typeof page.total === 'number' && offset >= page.total) break;
        if (offset > 50000) throw new Error('Safety limit reached');
        await sleep(250);
      }
      const verified = [];
      for (const [id] of candidates) {
        console.info(`Checking for empty chats (${verified.length} found) …`);
        if (location.pathname.includes(id)) { skipped++; continue; }
        const c = await api(`conversation/${id}`, token);
        if (titles.has(c.title) && !c.is_archived && !c.gizmo_id && !c.project_id && empty(c)) verified.push(id); else skipped++;
        await sleep(250);
      }
      if (!verified.length) { alert(`No verified empty chats found. Skipped ${skipped} candidates.`); return; }
      if (!confirm(`Verified empty chats: ${verified.length}.\nSkipped candidates: ${skipped}.\n\nPermanently delete these chats?`)) return;
      for (const id of verified) {
        console.info(`Deleting (${deleted}/${verified.length}) …`);
        const c = await api(`conversation/${id}`, token);
        if (location.pathname.includes(id) || !titles.has(c.title) || c.is_archived || c.gizmo_id || c.project_id || !empty(c)) { skipped++; continue; }
        await api(`conversation/${id}`, token, {method:'PATCH', body:JSON.stringify({is_visible:false})});
        deleted++;
        await sleep(350);
      }
      alert(`Deleted: ${deleted}. Skipped: ${skipped}. Reload the page to refresh your chat list.`);
    } catch(e) { alert(`Cleanup stopped: ${e.message}\nAlready deleted: ${deleted}.`); }
    finally { busy = false; }
  }
  GM_registerMenuCommand('Clean up empty chats', cleanup);
})();
