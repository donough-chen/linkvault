import type { Vault } from '../models/vault';

export interface CategoryStat {
	id: string;
	name: string;
	count: number;
	size: number;
}

export interface VaultStats {
	images: number;
	files: number;
	favoriteImages: number;
	favoriteFiles: number;
	imageSize: number;
	fileSize: number;
	imageSizeMissing: number;
	fileSizeMissing: number;
	totalSize: number;
	imageCategories: CategoryStat[];
	fileCategories: CategoryStat[];
}

/** 汇总资源库统计：数量、收藏、总大小（已知体积）与分类分布。 */
export function computeStats(vault: Vault): VaultStats {
	const imageSize = vault.images.reduce((s, i) => s + (i.size ?? 0), 0);
	const fileSize = vault.files.reduce((s, f) => s + (f.size ?? 0), 0);

	const imageCat = new Map(vault.imageCategories.map((c) => [c.id, c.name]));
	const fileCat = new Map(vault.fileCategories.map((c) => [c.id, c.name]));

	function byCategory<T extends { category: string; size?: number | null }>(items: T[], names: Map<string, string>): CategoryStat[] {
		const map = new Map<string, { count: number; size: number }>();
		for (const it of items) {
			const cur = map.get(it.category) ?? { count: 0, size: 0 };
			cur.count += 1;
			cur.size += it.size ?? 0;
			map.set(it.category, cur);
		}
		return [...map.entries()]
			.map(([id, v]) => ({ id, name: names.get(id) ?? id, count: v.count, size: v.size }))
			.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
	}

	return {
		images: vault.images.length,
		files: vault.files.length,
		favoriteImages: vault.images.filter((i) => i.favorite).length,
		favoriteFiles: vault.files.filter((f) => f.favorite).length,
		imageSize,
		fileSize,
		imageSizeMissing: vault.images.filter((i) => i.size == null).length,
		fileSizeMissing: vault.files.filter((f) => f.size == null).length,
		totalSize: imageSize + fileSize,
		imageCategories: byCategory(vault.images, imageCat),
		fileCategories: byCategory(vault.files, fileCat),
	};
}
