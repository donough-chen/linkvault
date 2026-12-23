import { create } from 'zustand';
import type { Vault } from '../models/vault';
import { emptyVault, parseVault } from '../models/vault';
import { readSnapshot, saveSnapshot, type ConnectionConfig } from '../services/settings';
import { createGist, getGist, patchGist } from '../services/gist';
import { decideSync, extractVaultContent, hasData, GIST_DESCRIPTION, GIST_FILENAME } from '../services/sync';
import {
	DEFAULT_VAULT_ID,
	makeVaultId,
	nextVaultName,
	readVaults,
	snapshotKey,
	writeVaults,
	type VaultEntry,
} from '../services/vaults';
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
	vaults: VaultEntry[];
	activeVaultId: string;

	connect(token: string, gistId: string): void;
	createAndConnect(token: string): Promise<void>;
	clearConnection(): void;
	sync(): Promise<void>;
	resolveConflict(choice: 'local' | 'remote'): Promise<void>;
	dismissConflict(): void;
	switchVault(id: string): void;
	addVault(name?: string): void;
	removeVault(id: string): void;
	renameVault(id: string, name: string): void;
}

type Disk = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function disk(): Disk | null {
	return typeof localStorage === 'undefined' ? null : localStorage;
}

const initialIndex = (() => {
	const d = disk();
	if (!d) return { activeId: DEFAULT_VAULT_ID as string | null, entries: [] as VaultEntry[] };
	return readVaults(d);
})();

const initialActiveId = initialIndex.activeId ?? DEFAULT_VAULT_ID;
const initialConfig = initialIndex.entries.find((e) => e.id === initialActiveId)?.config ?? null;

export const useSyncStore = create<SyncState>((set, get) => {
	/** 更新当前激活 Vault 的连接配置并持久化，返回更新后的 entries。 */
	function updateActiveConfig(config: ConnectionConfig | null): VaultEntry[] {
		const d = disk();
		const activeId = get().activeVaultId;
		if (!d) return get().vaults;
		const index = readVaults(d);
		const entries = index.entries.map((e) => (e.id === activeId ? { ...e, config } : e));
		writeVaults(d, { ...index, entries });
		return entries;
	}

	function recordSynced(updatedAt: string, revision: number) {
		const d = disk();
		if (d) saveSnapshot(d, { updatedAt, revision, at: new Date().toISOString() }, snapshotKey(get().activeVaultId));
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
		vaults: initialIndex.entries,
		activeVaultId: initialActiveId,

		connect: (token, gistId) => {
			const d = disk();
			if (!d) return;
			const config: ConnectionConfig = { token, gistId, autoSync: false };
			const entries = updateActiveConfig(config);
			set({ config, status: 'idle', error: null, vaults: entries });
		},

		createAndConnect: async (token) => {
			set({ status: 'syncing', error: null });
			try {
				const vault = useVaultStore.getState().vault;
				const gist = await createGist(token, GIST_DESCRIPTION, [{ filename: GIST_FILENAME, content: JSON.stringify(vault, null, 2) }]);
				const d = disk();
				const config: ConnectionConfig = { token, gistId: gist.id, autoSync: false };
				let entries = get().vaults;
				if (d) {
					entries = updateActiveConfig(config);
					saveSnapshot(d, { updatedAt: gist.updated_at, revision: vault.meta.revision, at: new Date().toISOString() }, snapshotKey(get().activeVaultId));
				}
				useVaultStore.getState().markSynced();
				set({ config, status: 'synced', lastSyncAt: new Date().toISOString(), error: null, vaults: entries });
			} catch (e) {
				fail(e);
			}
		},

		clearConnection: () => {
			const d = disk();
			if (!d) return;
			const entries = updateActiveConfig(null);
			set({ config: null, status: 'unconfigured', conflict: null, error: null, vaults: entries });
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
				const snapshot = d ? readSnapshot(d, snapshotKey(get().activeVaultId)) : null;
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

		switchVault: (id) => {
			const d = disk();
			if (!d) return;
			const index = readVaults(d);
			const entry = index.entries.find((e) => e.id === id);
			if (!entry) return;
			writeVaults(d, { ...index, activeId: id });
			useVaultStore.getState().switchVault(id);
			set({
				activeVaultId: id,
				config: entry.config,
				status: entry.config ? 'idle' : 'unconfigured',
				lastSyncAt: null,
				error: null,
				conflict: null,
				vaults: index.entries,
			});
		},

		addVault: (name) => {
			const d = disk();
			if (!d) return;
			const index = readVaults(d);
			const entry: VaultEntry = {
				id: makeVaultId(),
				name: name?.trim() || nextVaultName(index.entries),
				config: null,
			};
			const entries = [...index.entries, entry];
			writeVaults(d, { activeId: entry.id, entries });
			useVaultStore.getState().switchVault(entry.id);
			set({
				activeVaultId: entry.id,
				config: null,
				status: 'unconfigured',
				lastSyncAt: null,
				error: null,
				conflict: null,
				vaults: entries,
			});
		},

		removeVault: (id) => {
			const d = disk();
			if (!d) return;
			const index = readVaults(d);
			const target = index.entries.find((e) => e.id === id);
			if (!target) return;
			let entries = index.entries.filter((e) => e.id !== id);
			if (entries.length === 0) {
				entries = [{ id: DEFAULT_VAULT_ID, name: '默认 Vault', config: null }];
			}
			const wasActive = index.activeId === id;
			const nextActiveId = wasActive ? entries[0].id : index.activeId ?? entries[0].id;
			writeVaults(d, { activeId: nextActiveId, entries });
			if (wasActive) {
				useVaultStore.getState().switchVault(nextActiveId);
			}
			const active = entries.find((e) => e.id === nextActiveId) ?? null;
			set({
				activeVaultId: nextActiveId,
				config: active?.config ?? null,
				status: active?.config ? 'idle' : 'unconfigured',
				lastSyncAt: wasActive ? null : get().lastSyncAt,
				conflict: wasActive ? null : get().conflict,
				vaults: entries,
			});
		},

		renameVault: (id, name) => {
			const d = disk();
			const n = name.trim();
			if (!d || !n) return;
			const index = readVaults(d);
			const entries = index.entries.map((e) => (e.id === id ? { ...e, name: n } : e));
			writeVaults(d, { ...index, entries });
			set({ vaults: entries });
		},
	};
});
