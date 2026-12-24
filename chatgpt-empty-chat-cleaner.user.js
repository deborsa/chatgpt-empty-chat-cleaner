// ==UserScript==
// @name         ChatGPT – Leere Chats bereinigen
// @namespace    local.chatgpt.cleanup
// @version      1.1.1
// @updateURL    https://raw.githubusercontent.com/deborsa/chatgpt-empty-chat-cleaner/main/chatgpt-empty-chat-cleaner.user.js
// @downloadURL  https://raw.githubusercontent.com/deborsa/chatgpt-empty-chat-cleaner/main/chatgpt-empty-chat-cleaner.user.js
// @description  Prüft New Chats auf Nachrichten und bietet eine bestätigte Löschung an.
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
  const titles = new Set(['new chat', 'neuer chat']);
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
      if (!session.ok) throw new Error('Sitzung nicht verfügbar');
      const token = (await session.json()).accessToken;
      if (!token) throw new Error('Kein Sitzungstoken verfügbar');
      const candidates = new Map();
      let offset = 0;
      const seen = new Set();
      while (true) {
        console.info(`Chats durchsuchen (${offset}) …`);
        const page = await api(`conversations?offset=${offset}&limit=100&order=updated`, token);
        if (!Array.isArray(page?.items)) throw new Error('Unbekanntes Listenformat');
        if (!page.items.length) break;
        for (const c of page.items) {
          if (!uuid.test(c.id) || seen.has(c.id)) throw new Error('Chatliste hat sich verändert oder unbekanntes Format');
          seen.add(c.id);
          if (titles.has(String(c.title).trim().toLowerCase()) && !c.is_archived && !c.gizmo_id && !c.project_id) candidates.set(c.id, c);
        }
        offset += page.items.length;
        if (typeof page.total === 'number' && offset >= page.total) break;
        if (offset > 50000) throw new Error('Sicherheitslimit erreicht');
        await sleep(250);
      }
      const verified = [];
      for (const [id] of candidates) {
        console.info(`Leere Chats prüfen (${verified.length} gefunden) …`);
        if (location.pathname.includes(id)) { skipped++; continue; }
        const c = await api(`conversation/${id}`, token);
        if (titles.has(String(c.title).trim().toLowerCase()) && !c.is_archived && !c.gizmo_id && !c.project_id && empty(c)) verified.push(id); else skipped++;
        await sleep(250);
      }
      if (!verified.length) { alert(`Keine eindeutig leeren Chats gefunden. ${skipped} Kandidaten übersprungen.`); return; }
      if (!confirm(`${verified.length} eindeutig leere Chats gefunden.\n${skipped} Kandidaten übersprungen.\n\nDiese Chats unwiderruflich löschen?`)) return;
      for (const id of verified) {
        console.info(`Löschen (${deleted}/${verified.length}) …`);
        const c = await api(`conversation/${id}`, token);
        if (location.pathname.includes(id) || !titles.has(String(c.title).trim().toLowerCase()) || c.is_archived || c.gizmo_id || c.project_id || !empty(c)) { skipped++; continue; }
        await api(`conversation/${id}`, token, {method:'PATCH', body:JSON.stringify({is_visible:false})});
        deleted++;
        await sleep(350);
      }
      alert(`${deleted} Chats gelöscht. ${skipped} übersprungen. Bitte Seite neu laden.`);
    } catch(e) { alert(`Bereinigung gestoppt: ${e.message}\nBereits gelöscht: ${deleted}.`); }
    finally { busy = false; }
  }
  GM_registerMenuCommand('Leere Chats bereinigen', cleanup);
})();
