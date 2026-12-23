import type { FileItem, ImageItem, Vault } from '../models/vault';

interface NamedItem {
	id: string;
	name: string;
	url: string;
}

export interface DiffResult<T> {
	localOnly: T[];
	remoteOnly: T[];
	changed: Array<{ id: string; name: string; url: string }>;
}

export interface VaultDiff {
	images: DiffResult<ImageItem>;
	files: DiffResult<FileItem>;
}

/** 按 id 对比两个列表，区分「本机独有 / 云端独有 / 已修改」。 */
function diffList<T extends NamedItem>(local: T[], remote: T[]): DiffResult<T> {
	const localIds = new Set(local.map((x) => x.id));
	const remoteById = new Map(remote.map((x) => [x.id, x]));
	const localOnly = local.filter((x) => !remoteById.has(x.id));
	const remoteOnly = remote.filter((x) => !localIds.has(x.id));
	const changed = local
		.filter((x) => remoteById.has(x.id) && JSON.stringify(x) !== JSON.stringify(remoteById.get(x.id)))
		.map((x) => ({ id: x.id, name: x.name, url: x.url }));
	return { localOnly, remoteOnly, changed };
}

/** 对比本机与云端 Vault，返回图片/文件两个维度的差异。 */
export function diffVault(local: Vault, remote: Vault): VaultDiff {
	return {
		images: diffList(local.images, remote.images),
		files: diffList(local.files, remote.files),
	};
}

export function diffHasChanges(diff: VaultDiff): boolean {
	for (const key of ['images', 'files'] as const) {
		if (diff[key].localOnly.length || diff[key].remoteOnly.length || diff[key].changed.length) return true;
	}
	return false;
}
