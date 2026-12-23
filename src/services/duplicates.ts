import type { FileItem, ImageItem, Vault } from '../models/vault';

export interface DuplicateGroup<T> {
	url: string;
	items: T[];
}

export interface VaultDuplicates {
	images: DuplicateGroup<ImageItem>[];
	files: DuplicateGroup<FileItem>[];
}

function groupDuplicates<T extends { url: string }>(items: T[]): DuplicateGroup<T>[] {
	const map = new Map<string, T[]>();
	for (const item of items) {
		const key = item.url.trim();
		const list = map.get(key) ?? [];
		list.push(item);
		map.set(key, list);
	}
	return [...map.entries()]
		.filter(([, list]) => list.length > 1)
		.map(([url, list]) => ({ url, items: list }));
}

/** 找出图片与文件中 URL 重复的分组。 */
export function findDuplicates(vault: Vault): VaultDuplicates {
	return {
		images: groupDuplicates(vault.images),
		files: groupDuplicates(vault.files),
	};
}

export function duplicateCount(d: VaultDuplicates): number {
	return d.images.length + d.files.length;
}
