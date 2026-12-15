// Calls window.projectionlabPluginAPI by injecting into the PL tab's MAIN world.
import { PL_HOST_MATCHES } from './projectionlab';
import type { PlAccountRef, PlAccountValues, PlKind } from './types';

type PlOp =
  | { method: 'getAccounts'; key: string }
  | { method: 'updateAccountValues'; accountId: string; values: PlAccountValues; key: string };

type CallResult = { ok: true; data: unknown } | { ok: false; error: string };

async function plTabId(): Promise<number> {
  const tabs = await browser.tabs.query({ url: PL_HOST_MATCHES });
  const id = tabs.find((t) => t.id !== undefined)?.id;
  if (id === undefined) throw new Error('Open ProjectionLab in a tab, then sync.');
  return id;
}

async function run(op: PlOp): Promise<unknown> {
  const [injection] = await browser.scripting.executeScript({
    target: { tabId: await plTabId() },
    world: 'MAIN',
    args: [op],
    func: pageCall,
  });
  if (!injection) {
    throw new Error('Could not reach the ProjectionLab tab. Reload it and try again.');
  }
  const result = injection.result as CallResult | undefined;
  if (!result?.ok) throw new Error(result?.error ?? 'ProjectionLab call failed.');
  return result.data;
}

// Runs in the page's MAIN world: must be self-contained (no closure over module scope).
async function pageCall(op: PlOp): Promise<CallResult> {
  try {
    // PL injects the API after its app boots, so poll (~10s).
    const api = await (async () => {
      for (let i = 0; i < 100; i += 1) {
        if (window.projectionlabPluginAPI) return window.projectionlabPluginAPI;
        await new Promise((r) => setTimeout(r, 100));
      }
      throw new Error('ProjectionLab plugin API not found (page loaded, plugins enabled?)');
    })();

    switch (op.method) {
      case 'getAccounts':
        return { ok: true, data: await api.getAccounts({ key: op.key }) };
      case 'updateAccountValues':
        await api.updateAccountValues({
          accountId: op.accountId,
          values: op.values,
          key: op.key,
        });
        return { ok: true, data: null };
      default:
        return { ok: false, error: 'Unknown method' };
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

// PL leaves archived accounts out of this list.
export async function listPlAccounts(plKey: string): Promise<PlAccountRef[]> {
  const accounts = (await run({ method: 'getAccounts', key: plKey })) as PlAccountRef[];
  return accounts.map(({ id, name, kind, type }) => ({ id, name, kind, type }));
}

// PL keeps a real asset's worth under `value`, and a debt's `balance` as a positive amount owed.
export function valuesFor(kind: PlKind, valueDollars: number): PlAccountValues {
  if (kind === 'debt') return { balance: -valueDollars };
  if (kind === 'real-asset') return { value: valueDollars };
  return { balance: valueDollars };
}

export async function updateAccountValues(
  account: PlAccountRef,
  valueDollars: number,
  plKey: string,
): Promise<void> {
  await run({
    method: 'updateAccountValues',
    accountId: account.id,
    values: valuesFor(account.kind, valueDollars),
    key: plKey,
  });
}
