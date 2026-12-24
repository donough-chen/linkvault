import type { FileCategory, FileItem, ImageCategory, ImageItem, Vault } from './vault';
import { newCategoryId, newFileId, newImageId } from '../utils/id';

export interface ImageInput {
	name: string;
	url: string;
	category: string;
	format?: string;
	size?: number | null;
	width?: number | null;
	height?: number | null;
	tags?: string[];
	note?: string;
	favorite?: boolean;
}

export type CategoryDeleteStrategy = 'reassign' | 'uncategorized' | 'delete';

/** 丢弃值为 undefined 的键，从而让「显式 null」与「未提供」可区分。 */
function defined<T extends object>(obj: T): Partial<T> {
	return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}

/** 每次数据变更后推进 revision 与 updatedAt。 */
export function touch(vault: Vault, now = new Date().toISOString()): Vault {
	return { ...vault, meta: { ...vault.meta, updatedAt: now, revision: vault.meta.revision + 1 } };
}

function nextOrder(items: { order?: number }[]): number {
	return items.reduce((max, i) => Math.max(max, i.order ?? 0), -1) + 1;
}

function buildImageItem(input: ImageInput, order: number, now: string, id: string): ImageItem {
	return {
		id,
		name: input.name.trim(),
		url: input.url.trim(),
		category: input.category,
		format: input.format,
		size: input.size ?? null,
		width: input.width ?? null,
		height: input.height ?? null,
		tags: input.tags ?? [],
		note: input.note ?? '',
		favorite: input.favorite ?? false,
		order,
		createdAt: now,
		updatedAt: now,
	};
}

export function addImage(vault: Vault, input: ImageInput, now = new Date().toISOString(), id = newImageId()): { vault: Vault; item: ImageItem } {
	const item = buildImageItem(input, nextOrder(vault.images), now, id);
	return { vault: touch({ ...vault, images: [item, ...vault.images] }, now), item };
}

/** 批量添加图片：单次 revision 变更，全部置顶，按输入顺序分配 order。 */
export function addImages(vault: Vault, inputs: ImageInput[], now = new Date().toISOString()): { vault: Vault; items: ImageItem[] } {
	if (inputs.length === 0) return { vault, items: [] };
	const base = nextOrder(vault.images);
	const items = inputs.map((input, idx) => buildImageItem(input, base + idx, now, newImageId()));
	return { vault: touch({ ...vault, images: [...items, ...vault.images] }, now), items };
}

export function patchImage(vault: Vault, id: string, patch: Partial<ImageInput>, now = new Date().toISOString()): Vault {
	const clean = defined(patch);
	return touch(
		{
			...vault,
			images: vault.images.map((i) =>
				i.id === id
					? { ...i, ...clean, name: clean.name?.trim() ?? i.name, url: clean.url?.trim() ?? i.url, updatedAt: now }
					: i,
			),
		},
		now,
	);
}

/**
 * 静默回填图片元信息（尺寸/格式，来自图片实际加载）。
 * 仅补齐字段，不推进 revision / updatedAt，避免「自动探测」污染条目修改时间与排序。
 */
export function fillImageMeta(vault: Vault, id: string, patch: { width?: number; height?: number; format?: string }): Vault {
	return { ...vault, images: vault.images.map((i) => (i.id === id ? { ...i, ...patch } : i)) };
}

export function removeImages(vault: Vault, ids: string[], now = new Date().toISOString()): { vault: Vault; removed: ImageItem[] } {
	const removed = vault.images.filter((i) => ids.includes(i.id));
	return {
		vault: touch({ ...vault, images: vault.images.filter((i) => !ids.includes(i.id)) }, now),
		removed,
	};
}

export function toggleFavorite(vault: Vault, id: string, now = new Date().toISOString()): Vault {
	return touch(
		{
			...vault,
			images: vault.images.map((i) => (i.id === id ? { ...i, favorite: !i.favorite, updatedAt: now } : i)),
		},
		now,
	);
}

export function patchSettings(vault: Vault, patch: Partial<Vault['settings']>): Vault {
	return { ...vault, settings: { ...vault.settings, ...defined(patch) } };
}

export function addImageCategory(vault: Vault, name: string, color: string, icon?: string, now = new Date().toISOString(), id = newCategoryId()): { vault: Vault; category: ImageCategory } {
	const category: ImageCategory = { id, name: name.trim(), color, icon, order: nextOrder(vault.imageCategories) };
	return { vault: touch({ ...vault, imageCategories: [...vault.imageCategories, category] }, now), category };
}

export function patchImageCategory(vault: Vault, id: string, patch: { name?: string; color?: string; icon?: string }, now = new Date().toISOString()): Vault {
	const clean = defined(patch);
	return touch(
		{
			...vault,
			imageCategories: vault.imageCategories.map((c) =>
				c.id === id ? { ...c, ...clean, name: clean.name?.trim() ?? c.name } : c,
			),
		},
		now,
	);
}

export function removeImageCategory(vault: Vault, id: string, strategy: CategoryDeleteStrategy, targetId?: string, now = new Date().toISOString()): { vault: Vault; removedImages: ImageItem[] } {
	if (id === 'uncategorized') throw new Error('「未分类」不可删除');
	if (!vault.imageCategories.some((c) => c.id === id)) return { vault, removedImages: [] };

	let images = vault.images;
	let removedImages: ImageItem[] = [];
	if (strategy === 'delete') {
		removedImages = images.filter((i) => i.category === id);
		images = images.filter((i) => i.category !== id);
	} else {
		const to = strategy === 'reassign' && targetId && vault.imageCategories.some((c) => c.id === targetId) ? targetId : 'uncategorized';
		images = images.map((i) => (i.category === id ? { ...i, category: to, updatedAt: now } : i));
	}

	const settings =
		vault.settings.defaultImageCategory === id ? { ...vault.settings, defaultImageCategory: 'uncategorized' } : vault.settings;

	return {
		vault: touch({ ...vault, settings, imageCategories: vault.imageCategories.filter((c) => c.id !== id), images }, now),
		removedImages,
	};
}

export interface FileInput {
	name: string;
	url: string;
	category: string;
	format?: string;
	size?: number | null;
	openMode: 'external' | 'preview';
	tags?: string[];
	note?: string;
	favorite?: boolean;
}

function buildFileItem(input: FileInput, order: number, now: string, id: string): FileItem {
	return {
		id,
		name: input.name.trim(),
		url: input.url.trim(),
		category: input.category,
		format: input.format,
		size: input.size ?? null,
		openMode: input.openMode,
		tags: input.tags ?? [],
		note: input.note ?? '',
		favorite: input.favorite ?? false,
		order,
		createdAt: now,
		updatedAt: now,
	};
}

export function addFile(vault: Vault, input: FileInput, now = new Date().toISOString(), id = newFileId()): { vault: Vault; item: FileItem } {
	const item = buildFileItem(input, nextOrder(vault.files), now, id);
	return { vault: touch({ ...vault, files: [item, ...vault.files] }, now), item };
}

/** 批量添加文件：单次 revision 变更，全部置顶，按输入顺序分配 order。 */
export function addFiles(vault: Vault, inputs: FileInput[], now = new Date().toISOString()): { vault: Vault; items: FileItem[] } {
	if (inputs.length === 0) return { vault, items: [] };
	const base = nextOrder(vault.files);
	const items = inputs.map((input, idx) => buildFileItem(input, base + idx, now, newFileId()));
	return { vault: touch({ ...vault, files: [...items, ...vault.files] }, now), items };
}

export function patchFile(vault: Vault, id: string, patch: Partial<FileInput>, now = new Date().toISOString()): Vault {
	const clean = defined(patch);
	return touch(
		{
			...vault,
			files: vault.files.map((f) =>
				f.id === id ? { ...f, ...clean, name: clean.name?.trim() ?? f.name, url: clean.url?.trim() ?? f.url, updatedAt: now } : f,
			),
		},
		now,
	);
}

export function removeFiles(vault: Vault, ids: string[], now = new Date().toISOString()): { vault: Vault; removed: FileItem[] } {
	const removed = vault.files.filter((f) => ids.includes(f.id));
	return {
		vault: touch({ ...vault, files: vault.files.filter((f) => !ids.includes(f.id)) }, now),
		removed,
	};
}

export function toggleFileFavorite(vault: Vault, id: string, now = new Date().toISOString()): Vault {
	return touch(
		{
			...vault,
			files: vault.files.map((f) => (f.id === id ? { ...f, favorite: !f.favorite, updatedAt: now } : f)),
		},
		now,
	);
}

export function addFileCategory(vault: Vault, name: string, openMode: 'external' | 'preview' = 'preview', now = new Date().toISOString(), id = newCategoryId()): { vault: Vault; category: FileCategory } {
	const category: FileCategory = { id, name: name.trim(), builtin: false, openMode, order: nextOrder(vault.fileCategories) };
	return { vault: touch({ ...vault, fileCategories: [...vault.fileCategories, category] }, now), category };
}

export function patchFileCategory(vault: Vault, id: string, patch: { name?: string; openMode?: 'external' | 'preview' }, now = new Date().toISOString()): Vault {
	const clean = defined(patch);
	return touch(
		{
			...vault,
			fileCategories: vault.fileCategories.map((c) => (c.id === id ? { ...c, ...clean, name: clean.name?.trim() ?? c.name } : c)),
		},
		now,
	);
}

export function removeFileCategory(vault: Vault, id: string, now = new Date().toISOString()): { vault: Vault; removedFiles: FileItem[] } {
	const cat = vault.fileCategories.find((c) => c.id === id);
	if (!cat) return { vault, removedFiles: [] };
	if (cat.builtin) throw new Error('内置文件分类不可删除');
	const removedFiles = vault.files.filter((f) => f.category === id);
	return {
		vault: touch(
			{
				...vault,
				fileCategories: vault.fileCategories.filter((c) => c.id !== id),
				files: vault.files.filter((f) => f.category !== id),
			},
			now,
		),
		removedFiles,
	};
}

/** 按 id 集合批量更新条目（内部工具）。 */
function patchWhere<T extends { id: string; updatedAt: string }>(items: T[], ids: string[], updater: (item: T) => T): T[] {
	const set = new Set(ids);
	return items.map((i) => (set.has(i.id) ? updater(i) : i));
}

export function moveImages(vault: Vault, ids: string[], category: string, now = new Date().toISOString()): Vault {
	return touch({ ...vault, images: patchWhere(vault.images, ids, (i) => ({ ...i, category, updatedAt: now })) }, now);
}

export function moveFiles(vault: Vault, ids: string[], category: string, now = new Date().toISOString()): Vault {
	return touch({ ...vault, files: patchWhere(vault.files, ids, (f) => ({ ...f, category, updatedAt: now })) }, now);
}

export function addTagImages(vault: Vault, ids: string[], tag: string, now = new Date().toISOString()): Vault {
	const t = tag.trim();
	if (!t) return vault;
	return touch(
		{ ...vault, images: patchWhere(vault.images, ids, (i) => (i.tags ?? []).includes(t) ? i : { ...i, tags: [...(i.tags ?? []), t], updatedAt: now }) },
		now,
	);
}

export function addTagFiles(vault: Vault, ids: string[], tag: string, now = new Date().toISOString()): Vault {
	const t = tag.trim();
	if (!t) return vault;
	return touch(
		{ ...vault, files: patchWhere(vault.files, ids, (f) => (f.tags ?? []).includes(t) ? f : { ...f, tags: [...(f.tags ?? []), t], updatedAt: now }) },
		now,
	);
}

export function setFavoriteImages(vault: Vault, ids: string[], value: boolean, now = new Date().toISOString()): Vault {
	return touch({ ...vault, images: patchWhere(vault.images, ids, (i) => ({ ...i, favorite: value, updatedAt: now })) }, now);
}

export function setFavoriteFiles(vault: Vault, ids: string[], value: boolean, now = new Date().toISOString()): Vault {
	return touch({ ...vault, files: patchWhere(vault.files, ids, (f) => ({ ...f, favorite: value, updatedAt: now })) }, now);
}

/** 把 activeId 移动到 overId 的位置，并按新顺序重设全局 order。 */
export function reorderImages(vault: Vault, activeId: string, overId: string, now = new Date().toISOString()): Vault {
	const sorted = [...vault.images].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
	const from = sorted.findIndex((i) => i.id === activeId);
	const to = sorted.findIndex((i) => i.id === overId);
	if (from < 0 || to < 0 || from === to) return vault;
	const [moved] = sorted.splice(from, 1);
	sorted.splice(to, 0, moved);
	const byId = new Map(vault.images.map((i) => [i.id, i]));
	const images = sorted.map((i, idx) => ({ ...byId.get(i.id)!, order: idx }));
	return touch({ ...vault, images }, now);
}

/** 把 activeId 移动到 overId 的位置，并按新顺序重设全局 order。 */
export function reorderFiles(vault: Vault, activeId: string, overId: string, now = new Date().toISOString()): Vault {
	const sorted = [...vault.files].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
	const from = sorted.findIndex((f) => f.id === activeId);
	const to = sorted.findIndex((f) => f.id === overId);
	if (from < 0 || to < 0 || from === to) return vault;
	const [moved] = sorted.splice(from, 1);
	sorted.splice(to, 0, moved);
	const byId = new Map(vault.files.map((f) => [f.id, f]));
	const files = sorted.map((f, idx) => ({ ...byId.get(f.id)!, order: idx }));
	return touch({ ...vault, files }, now);
}

/** 复制图片条目：生成新 id、名称加「副本」后缀、置顶、时间戳刷新。 */
export function duplicateImage(vault: Vault, id: string, now = new Date().toISOString(), newId = newImageId()): Vault {
	const src = vault.images.find((i) => i.id === id);
	if (!src) return vault;
	const copy: ImageItem = {
		...src,
		id: newId,
		name: `${src.name} 副本`,
		favorite: false,
		order: nextOrder(vault.images),
		createdAt: now,
		updatedAt: now,
	};
	return touch({ ...vault, images: [copy, ...vault.images] }, now);
}

/** 复制文件条目：生成新 id、名称加「副本」后缀、置顶、时间戳刷新。 */
export function duplicateFile(vault: Vault, id: string, now = new Date().toISOString(), newId = newFileId()): Vault {
	const src = vault.files.find((f) => f.id === id);
	if (!src) return vault;
	const copy: FileItem = {
		...src,
		id: newId,
		name: `${src.name} 副本`,
		favorite: false,
		order: nextOrder(vault.files),
		createdAt: now,
		updatedAt: now,
	};
	return touch({ ...vault, files: [copy, ...vault.files] }, now);
}
