const apiUrlInput = document.getElementById('apiUrl') as HTMLInputElement;
const apiSecretInput = document.getElementById('apiSecret') as HTMLInputElement;
const saveBtn = document.getElementById('save') as HTMLButtonElement;
const statusEl = document.getElementById('status') as HTMLParagraphElement;

// Load saved settings
chrome.storage.sync.get(['apiUrl', 'apiSecret'], (items) => {
  if (items.apiUrl) apiUrlInput.value = items.apiUrl as string;
  if (items.apiSecret) apiSecretInput.value = items.apiSecret as string;
});

saveBtn.addEventListener('click', () => {
  chrome.storage.sync.set(
    {
      apiUrl: apiUrlInput.value.trim(),
      apiSecret: apiSecretInput.value.trim(),
    },
    () => {
      statusEl.textContent = 'Saved!';
      setTimeout(() => (statusEl.textContent = ''), 2000);
    }
  );
});
