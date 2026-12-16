import { sendMessage } from '@/lib/messaging';
import type { SyncResult } from '@/lib/types';

const statusEl = document.querySelector<HTMLElement>('#status')!;
const syncBtn = document.querySelector<HTMLButtonElement>('#sync')!;

const noResponse = 'No response from the extension. Reload it and retry.';

document.querySelector<HTMLButtonElement>('#open-options')!.addEventListener('click', () => {
  browser.runtime.openOptionsPage();
});

document.querySelector<HTMLButtonElement>('#map-accounts')!.addEventListener('click', () => {
  browser.runtime.openOptionsPage();
});

// Turn a dropped message channel into an error result, not an unhandled rejection.
async function syncNow(): Promise<SyncResult> {
  try {
    return await sendMessage('syncNow');
  } catch {
    return { ok: false, error: noResponse };
  }
}

// Disabled while a sync runs: concurrent bridge calls race (one budget at a time).
syncBtn.addEventListener('click', async () => {
  syncBtn.disabled = true;
  statusEl.textContent = 'Syncing...';
  try {
    const result = await syncNow();
    statusEl.textContent = result.ok ? (result.detail ?? 'Done') : (result.error ?? noResponse);
  } finally {
    syncBtn.disabled = false;
  }
});
