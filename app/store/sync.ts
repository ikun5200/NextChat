import { StoreKey } from "../constant";
import { createPersistStore } from "../utils/store";
import {
  AppState,
  getLocalAppState,
  GetStoreState,
  mergeAppState,
  setLocalAppState,
} from "../utils/sync";
import { downloadAs, readFromFile } from "../utils";
import { showToast } from "../components/ui-lib";
import Locale from "../locales";

export type SyncStore = GetStoreState<typeof useSyncStore>;

const DEFAULT_SYNC_STATE = {};

export const useSyncStore = createPersistStore(
  DEFAULT_SYNC_STATE,
  () => ({
    export() {
      const state = getLocalAppState();
      const datePart = `${new Date()
        .toLocaleDateString()
        .replace(/\//g, "_")} ${new Date()
        .toLocaleTimeString()
        .replace(/:/g, "_")}`;

      const fileName = `Backup-${datePart}.json`;
      downloadAs(JSON.stringify(state), fileName);
    },

    async import() {
      const rawContent = await readFromFile();

      try {
        const remoteState = JSON.parse(rawContent) as AppState;
        const localState = getLocalAppState();
        mergeAppState(localState, remoteState);
        setLocalAppState(localState);
        location.reload();
      } catch (e) {
        console.error("[Import]", e);
        showToast(Locale.Settings.Sync.ImportFailed);
      }
    },
  }),
  {
    name: StoreKey.Sync,
    version: 2,

    // Cloud sync was removed in the static build. Keep only local backups.
    migrate() {
      return {} as any;
    },
  },
);
