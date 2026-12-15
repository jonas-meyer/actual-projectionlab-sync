// Bridge fetches run in the background worker to avoid page CORS.
import { getAccountBalances, listAccounts } from '@/lib/actualClient';
import { ymd } from '@/lib/date';
import { autoLinkByName, reconcile, sumBalancesByPlAccount } from '@/lib/mapping';
import { onMessage } from '@/lib/messaging';
import { listPlAccounts, updateAccountValues } from '@/lib/plClient';
import { store } from '@/lib/storage';
import type {
  ActualAccount,
  MapperData,
  Mapping,
  PlAccountRef,
  Settings,
  SyncResult,
} from '@/lib/types';

export default defineBackground(() => {
  onMessage('syncNow', runSync);
  onMessage('getMapperData', runGetMapperData);
});

type SettingsGate = { ok: false; error: string } | { ok: true; settings: Settings };

function requireSettings(s: Partial<Settings>): SettingsGate {
  if (!s.bridgeUrl || !s.apiKey || !s.syncId) {
    return { ok: false, error: 'Set the bridge URL, API key, and Sync ID in Settings.' };
  }
  if (!s.plKey) {
    return { ok: false, error: 'Add your ProjectionLab Plugin API key in Settings.' };
  }
  return {
    ok: true,
    settings: {
      bridgeUrl: s.bridgeUrl,
      apiKey: s.apiKey,
      syncId: s.syncId,
      plKey: s.plKey,
      encryptionPassword: s.encryptionPassword,
    },
  };
}

async function pushCurrentBalances(
  plKey: string,
  mapping: Mapping,
  currentByActualId: Map<string, number>,
  plById: Map<string, PlAccountRef>,
): Promise<{ updated: number; missing: number }> {
  let updated = 0;
  let missing = 0;
  for (const [plId, cents] of sumBalancesByPlAccount(mapping, currentByActualId)) {
    const account = plById.get(plId);
    // Archived or deleted in PL after it was mapped.
    if (!account) {
      missing += 1;
      continue;
    }
    await updateAccountValues(account, cents / 100, plKey);
    updated += 1;
  }
  return { updated, missing };
}

async function runSync(): Promise<SyncResult> {
  const gate = requireSettings(await store.settings.getValue());
  if (!gate.ok) return gate;
  const { settings } = gate;
  const mapping = await store.mapping.getValue();
  if (Object.keys(mapping).length === 0) {
    return { ok: false, error: 'No accounts mapped yet. Use "Map accounts" first.' };
  }
  try {
    const [plAccounts, balances] = await Promise.all([
      listPlAccounts(settings.plKey),
      getAccountBalances(settings, ymd(new Date())),
    ]);
    const plById = new Map<string, PlAccountRef>(plAccounts.map((p) => [p.id, p]));
    const currentByActualId = new Map(balances.map((b) => [b.account, b.balance]));
    const { updated, missing } = await pushCurrentBalances(
      settings.plKey,
      mapping,
      currentByActualId,
      plById,
    );
    const detail = `Updated ${updated} ProjectionLab account(s) from Actual.`;
    if (missing === 0) return { ok: true, detail };
    return {
      ok: true,
      detail: `${detail} ${missing} mapped account(s) no longer exist in ProjectionLab. Open "Map accounts" to relink.`,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function reconcileMapping(
  accounts: ActualAccount[],
  plAccounts: PlAccountRef[],
): Promise<string> {
  // Don't prune against an empty list (PL still loading would look "all stale").
  if (accounts.length === 0 || plAccounts.length === 0) return '';
  const mapping = await store.mapping.getValue();
  const { valid, unmappedActual, unmappedPl } = reconcile(mapping, accounts, plAccounts);
  const links = autoLinkByName(unmappedActual, unmappedPl);
  const removed = Object.keys(mapping).length - Object.keys(valid).length;
  const added = Object.keys(links).length;
  if (removed === 0 && added === 0) return '';
  await store.mapping.setValue({ ...valid, ...links });
  const parts: string[] = [];
  if (removed) parts.push(`removed ${removed} stale link${removed === 1 ? '' : 's'}`);
  if (added) parts.push(`matched ${added} by name`);
  return parts.join(', ');
}

async function runGetMapperData(): Promise<MapperData> {
  const gate = requireSettings(await store.settings.getValue());
  if (!gate.ok) return gate;
  const { settings } = gate;
  try {
    const [accounts, plAccounts] = await Promise.all([
      listAccounts(settings),
      listPlAccounts(settings.plKey),
    ]);
    const note = await reconcileMapping(accounts, plAccounts);
    return {
      ok: true,
      actualAccounts: accounts.map((a) => ({ id: a.id, name: a.name })),
      plAccounts,
      note,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
