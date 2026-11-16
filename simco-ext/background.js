// SimCo Helper - service worker
// Pone "ON" en el ícono de la extensión cuando la pestaña está en Landscape.

chrome.runtime.onMessage.addListener((msg, sender) => {
  const tabId = sender.tab?.id;
  if (tabId === undefined) return;

  chrome.action.setBadgeText({ tabId, text: msg.enLandscape ? 'ON' : '' });
  chrome.action.setBadgeBackgroundColor({ tabId, color: '#1f8f4e' });
});
