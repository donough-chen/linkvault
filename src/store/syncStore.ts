import { create } from 'zustand';
import type { Vault } from '../models/vault';
import { emptyVault, parseVault } from '../models/vault';
import { clearConfig, readConfig, readSnapshot, saveConfig, saveSnapshot, type ConnectionConfig, type Snapshot } from '../services/settings';
import { createGist, getGist, patchGist } from '../services/gist';
import { decideSync, extractVaultContent, hasData, GIST_DESCRIPTION, GIST_FILENAME } from '../services/sync';
import { useVaultStore } from './vaultStore';

export type SyncStatus = 'unconfigured' | 'idle' | 'syncing' | 'synced' | 'error';

interface ConflictInfo {
	remote: Vault;
	remoteUpdatedAt: string;
}

interface SyncState {
	status: SyncStatus;
	lastSyncAt: string | null;
	error: string | null;
	config: ConnectionConfig | null;
	conflict: ConflictInfo | null;

	connect(token: string, gistId: string): void;
	createAndConnect(token: string): Promise<void>;
	clearConnection(): void;
	sync(): Promise<void>;
	resolveConflict(choice: 'local' | 'remote'): Promise<void>;
	dismissConflict(): void;
}

type Disk = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function disk(): Disk | null {
	return typeof localStorage === 'undefined' ? null : localStorage;
}

const initialConfig = (() => {
	const d = disk();
	return d ? readConfig(d) : null;
})();

export const useSyncStore = create<SyncState>((set, get) => {
	function recordSynced(updatedAt: string, revision: number) {
		const d = disk();
		if (d) saveSnapshot(d, { updatedAt, revision, at: new Date().toISOString() });
		useVaultStore.getState().markSynced();
		set({ status: 'synced', lastSyncAt: new Date().toISOString(), error: null });
	}

	function fail(error: unknown) {
		set({ status: 'error', error: error instanceof Error ? error.message : '同步失败' });
	}

	return {
		status: initialConfig ? 'idle' : 'unconfigured',
		lastSyncAt: null,
		error: null,
		config: initialConfig,
		conflict: null,

		connect: (token, gistId) => {
			const d = disk();
			if (!d) return;
			const config: ConnectionConfig = { token, gistId, autoSync: false };
			saveConfig(d, config);
			set({ config, status: 'idle', error: null });
		},

		createAndConnect: async (token) => {
			set({ status: 'syncing', error: null });
			try {
				const vault = useVaultStore.getState().vault;
				const gist = await createGist(token, GIST_DESCRIPTION, [{ filename: GIST_FILENAME, content: JSON.stringify(vault, null, 2) }]);
				const d = disk();
				const config: ConnectionConfig = { token, gistId: gist.id, autoSync: false };
				if (d) {
					saveConfig(d, config);
					saveSnapshot(d, { updatedAt: gist.updated_at, revision: vault.meta.revision, at: new Date().toISOString() });
				}
				useVaultStore.getState().markSynced();
				set({ config, status: 'synced', lastSyncAt: new Date().toISOString(), error: null });
			} catch (e) {
				fail(e);
			}
		},

		clearConnection: () => {
			const d = disk();
			if (d) clearConfig(d);
			set({ config: null, status: 'unconfigured', conflict: null, error: null });
		},

		sync: async () => {
			const config = get().config;
			if (!config) {
				set({ status: 'unconfigured' });
				return;
			}
			set({ status: 'syncing', error: null });
			try {
				const remoteGist = await getGist(config.token, config.gistId);
				const remoteRaw = extractVaultContent(remoteGist);
				let remoteVault: Vault | null = null;
				if (remoteRaw !== null) {
					try {
						remoteVault = parseVault(remoteRaw);
					} catch (err) {
						set({ status: 'error', error: `云端数据不是合法 JSON，已保留本地数据：${(err as Error).message}` });
						return;
					}
				}

				const d = disk();
				const snapshot = d ? readSnapshot(d) : null;
				const { vault: localVault, dirty } = useVaultStore.getState();

				const decision = decideSync({
					dirty,
					snapshotUpdatedAt: snapshot?.updatedAt ?? null,
					remoteUpdatedAt: remoteGist.updated_at,
					localHasData: hasData(localVault),
					remoteHasData: remoteVault !== null && hasData(remoteVault),
				});

				if (decision === 'push') {
					const result = await patchGist(config.token, config.gistId, [{ filename: GIST_FILENAME, content: JSON.stringify(localVault, null, 2) }], GIST_DESCRIPTION);
					recordSynced(result.updated_at, localVault.meta.revision);
				} else if (decision === 'pull') {
					if (remoteVault) {
						useVaultStore.getState().importVault(remoteVault);
						recordSynced(remoteGist.updated_at, remoteVault.meta.revision);
					} else {
						recordSynced(remoteGist.updated_at, localVault.meta.revision);
					}
				} else if (decision === 'conflict') {
					set({ conflict: { remote: remoteVault ?? emptyVault(), remoteUpdatedAt: remoteGist.updated_at } });
				} else {
					set({ status: 'synced', lastSyncAt: new Date().toISOString(), error: null });
				}
			} catch (e) {
				fail(e);
			}
		},

		resolveConflict: async (choice) => {
			const { conflict, config } = get();
			if (!conflict || !config) return;
			set({ conflict: null, status: 'syncing' });
			try {
				if (choice === 'local') {
					const localVault = useVaultStore.getState().vault;
					const result = await patchGist(config.token, config.gistId, [{ filename: GIST_FILENAME, content: JSON.stringify(localVault, null, 2) }], GIST_DESCRIPTION);
					recordSynced(result.updated_at, localVault.meta.revision);
				} else {
					useVaultStore.getState().importVault(conflict.remote);
					recordSynced(conflict.remoteUpdatedAt, conflict.remote.meta.revision);
				}
			} catch (e) {
				fail(e);
			}
		},

		dismissConflict: () => {
			set({ conflict: null });
		},
	};
});
