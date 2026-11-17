// SimCo Helper - service worker
// Shows "ON" on the extension icon while the tab is on Landscape.

chrome.runtime.onMessage.addListener((msg, sender) => {
  const tab_id = sender.tab?.id;
  if (tab_id === undefined) return;

  chrome.action.setBadgeText({ tabId: tab_id, text: msg.on_landscape ? 'ON' : '' });
  chrome.action.setBadgeBackgroundColor({ tabId: tab_id, color: '#1f8f4e' });
});
