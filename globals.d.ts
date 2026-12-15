import type { PlAccountRef, PlAccountValues } from './lib/types';

declare global {
  interface Window {
    // Only present once the user enables Plugins in ProjectionLab.
    // Reference: https://app.projectionlab.com/docs/
    projectionlabPluginAPI?: {
      getAccounts(params: { key: string }): Promise<PlAccountRef[]>;
      updateAccountValues(params: {
        accountId: string;
        values: PlAccountValues;
        key: string;
      }): Promise<void>;
    };
  }
}
