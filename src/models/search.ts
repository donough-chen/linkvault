import type { FileItem, ImageItem, Vault } from './vault';

export type SearchHit =
	| { kind: 'image'; item: ImageItem; score: number }
	| { kind: 'file'; item: FileItem; score: number };

export interface SearchResult {
	images: SearchHit[];
	files: SearchHit[];
	total: number;
}

/**
 * 全局搜索：跨图片与文件，多关键词空格分隔（AND），支持 `#tag` 搜标签。
 * 排序：名称完全匹配 > 前缀 > 包含 > 分类/标签/格式/URL/备注，同分按最近修改倒序。
 */
export function searchVault(vault: Vault, query: string): SearchResult {
	const q = query.trim();
	if (!q) return { images: [], files: [], total: 0 };

	const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
	const tagTokens = tokens.filter((t) => t.startsWith('#')).map((t) => t.slice(1));
	const wordTokens = tokens.filter((t) => !t.startsWith('#'));

	const imageCat = new Map(vault.imageCategories.map((c) => [c.id, c.name]));
	const fileCat = new Map(vault.fileCategories.map((c) => [c.id, c.name]));

	function scoreItem(item: ImageItem | FileItem, categoryName: string, kind: 'image' | 'file'): SearchHit | null {
		const name = item.name.toLowerCase();
		const url = item.url.toLowerCase();
		const category = categoryName.toLowerCase();
		const tags = (item.tags ?? []).map((t) => t.toLowerCase());
		const note = (item.note ?? '').toLowerCase();
		const format = (item.format ?? '').toLowerCase();

		for (const tag of tagTokens) {
			if (!tags.some((t) => t.includes(tag))) return null;
		}
		for (const word of wordTokens) {
			const hit =
				name.includes(word) ||
				url.includes(word) ||
				category.includes(word) ||
				tags.some((t) => t.includes(word)) ||
				note.includes(word) ||
				format.includes(word);
			if (!hit) return null;
		}

		let score = 0;
		const first = wordTokens[0];
		if (first) {
			if (name === first) score += 100;
			else if (name.startsWith(first)) score += 80;
			else if (name.includes(first)) score += 60;
			if (category.includes(first)) score += 40;
			if (tags.some((t) => t.includes(first))) score += 40;
			if (format === first) score += 35;
			if (url.includes(first)) score += 20;
			if (note.includes(first)) score += 20;
		}
		return { kind, item, score } as SearchHit;
	}

	const byUpdated = (a: SearchHit, b: SearchHit) => b.score - a.score || b.item.updatedAt.localeCompare(a.item.updatedAt);

	const images = vault.images
		.map((i) => scoreItem(i, imageCat.get(i.category) ?? i.category, 'image'))
		.filter((h): h is SearchHit => h !== null)
		.sort(byUpdated);

	const files = vault.files
		.map((f) => scoreItem(f, fileCat.get(f.category) ?? f.category, 'file'))
		.filter((h): h is SearchHit => h !== null)
		.sort(byUpdated);

	return { images, files, total: images.length + files.length };
}
