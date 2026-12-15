export interface Settings {
  bridgeUrl: string;
  apiKey: string;
  syncId: string;
  encryptionPassword?: string; // only for end-to-end-encrypted budgets
  plKey: string;
}

export type Mapping = Record<string, string>; // Actual account id -> ProjectionLab account id

// actual-http-api wraps every response payload in `{ data }`.
export interface ActualResponse<T> {
  data: T;
}

export interface ActualAccount {
  id: string;
  name: string;
  offbudget: boolean;
  closed: boolean;
}

// `balance` is integer minor units.
export interface AccountBalance {
  account: string;
  balance: number;
}

export type PlKind = 'account' | 'debt' | 'real-asset';

export interface PlAccountRef {
  id: string;
  name: string;
  kind: PlKind;
  type: string;
}

export type PlAccountValues = { balance: number } | { value: number };

export interface MapperData {
  ok: boolean;
  error?: string;
  actualAccounts?: { id: string; name: string }[];
  plAccounts?: PlAccountRef[];
  note?: string;
}

export interface SyncResult {
  ok: boolean;
  error?: string;
  detail?: string;
}
