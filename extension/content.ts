/**
 * Knowledge Pipeline — Content Script
 *
 * Listens for KP_TOAST messages from the background worker and displays
 * a brief toast notification on the current page.
 */

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type !== 'KP_TOAST') return;

  showToast(msg.message, msg.status === 'success' ? '#10b981' : '#ef4444');
});

function showToast(message: string, color: string) {
  // Remove any existing toast
  document.getElementById('kp-toast')?.remove();

  const toast = document.createElement('div');
  toast.id = 'kp-toast';
  toast.textContent = message;

  Object.assign(toast.style, {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    zIndex: '2147483647',
    background: color,
    color: '#fff',
    padding: '12px 20px',
    borderRadius: '10px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: '14px',
    fontWeight: '500',
    maxWidth: '340px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
    transition: 'opacity 0.3s ease',
    opacity: '1',
  } as Partial<CSSStyleDeclaration>);

  document.body.appendChild(toast);

  // Fade out after 4 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}
