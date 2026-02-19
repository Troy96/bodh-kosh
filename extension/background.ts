/**
 * Knowledge Pipeline — Chrome Extension Background Service Worker (MV3)
 *
 * Responsibilities:
 * 1. Register right-click context menu item
 * 2. On menu click: read the selected text + tab metadata
 * 3. POST to the Knowledge Pipeline API
 * 4. Notify the content script to show a toast
 */

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'save-to-knowledge-pipeline',
    title: 'Save to Knowledge Pipeline',
    contexts: ['selection'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'save-to-knowledge-pipeline') return;

  const selectedText = info.selectionText;
  if (!selectedText) return;

  const { apiUrl, apiSecret } = await chrome.storage.sync.get(['apiUrl', 'apiSecret']);

  const url = (apiUrl as string) || 'http://localhost:3000';
  const secret = (apiSecret as string) || '';

  // Collect metadata from the tab
  const pageUrl = tab?.url ?? '';
  const pageTitle = tab?.title ?? '';

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (secret) headers['Authorization'] = `Bearer ${secret}`;

    const res = await fetch(`${url}/api/ingest/text`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        text: selectedText,
        url: pageUrl,
        pageTitle,
        sourceType: 'Article',
      }),
    });

    const data = await res.json();

    if (res.ok) {
      // Notify content script to show success toast
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, {
          type: 'KP_TOAST',
          status: 'success',
          message: `Highlight saved! Tags: ${data.highlight?.tags?.join(', ') ?? '—'}`,
        });
      }
    } else {
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, {
          type: 'KP_TOAST',
          status: 'error',
          message: `Error: ${data.error ?? 'Unknown error'}`,
        });
      }
    }
  } catch (err) {
    console.error('[KP Extension] Fetch error:', err);
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, {
        type: 'KP_TOAST',
        status: 'error',
        message: 'Could not reach Knowledge Pipeline API',
      });
    }
  }
});
