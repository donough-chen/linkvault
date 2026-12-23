import { z } from 'zod';
import { DRAFT_KEY } from './storage';
import { configSchema, readConfig, SNAPSHOT_KEY, type ConnectionConfig } from './settings';

/** 多 Vault 管理：每个 Vault 有独立名称、可选 Gist 连接，以及独立的本地草稿/快照分片。 */

export const VAULTS_KEY = 'linkvault:vaults:v1';
export const DEFAULT_VAULT_ID = 'default';

const vaultEntrySchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	config: configSchema.nullable(),
});

const indexSchema = z.object({
	activeId: z.string().nullable(),
	entries: z.array(vaultEntrySchema),
});

export interface VaultEntry {
	id: string;
	name: string;
	config: ConnectionConfig | null;
}

export interface VaultsIndex {
	activeId: string | null;
	entries: VaultEntry[];
}

type Disk = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** 每个 Vault 的本地草稿分片键；默认 Vault 沿用旧键，保证既有数据不丢。 */
export function draftKey(id: string): string {
	return id === DEFAULT_VAULT_ID ? DRAFT_KEY : `linkvault:draft:v1:${id}`;
}

/** 每个 Vault 的同步快照键；默认 Vault 沿用旧键。 */
export function snapshotKey(id: string): string {
	return id === DEFAULT_VAULT_ID ? SNAPSHOT_KEY : `linkvault:snapshot:v1:${id}`;
}

export function makeVaultId(): string {
	return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function emptyIndex(): VaultsIndex {
	return { activeId: null, entries: [] };
}

/** 读取 vaults 索引；首次读取时把旧的单连接配置迁移为默认 Vault。 */
export function readVaults(disk: Disk): VaultsIndex {
	const raw = disk.getItem(VAULTS_KEY);
	if (raw) {
		try {
			const parsed = indexSchema.parse(JSON.parse(raw));
			if (parsed.entries.length > 0) return parsed;
		} catch {
			// 索引损坏则回退到迁移路径
		}
	}
	const legacyConfig = readConfig(disk);
	const entry: VaultEntry = { id: DEFAULT_VAULT_ID, name: '默认 Vault', config: legacyConfig };
	const index: VaultsIndex = { activeId: DEFAULT_VAULT_ID, entries: [entry] };
	writeVaults(disk, index);
	return index;
}

export function writeVaults(disk: Disk, index: VaultsIndex): void {
	disk.setItem(VAULTS_KEY, JSON.stringify(index));
}

/** 生成一个不重复的默认名称。 */
export function nextVaultName(entries: VaultEntry[], base = 'Vault'): string {
	const names = new Set(entries.map((e) => e.name));
	let i = entries.length + 1;
	while (names.has(`${base} ${i}`)) i += 1;
	return `${base} ${i}`;
}
