import { describe, expect, it } from 'vitest';
import { emptyVault } from './vault';
import {
	addFile,
	addFiles,
	addFileCategory,
	addImage,
	addImages,
	addImageCategory,
	duplicateFile,
	duplicateImage,
	fillImageMeta,
	patchFile,
	patchImage,
	patchImageCategory,
	removeFileCategory,
	removeFiles,
	removeImageCategory,
	removeImages,
	reorderFiles,
	reorderImages,
	toggleFavorite,
	toggleFileFavorite,
	touch,
} from './mutations';

describe('图片条目变更', () => {
	it('新增条目置顶、字段齐全、revision 自增', () => {
		const base = emptyVault();
		const { vault, item } = addImage(base, { name: 'Banner', url: 'https://a.com/b.png', category: 'uncategorized' }, '2026-01-01T00:00:00Z');
		expect(item.id).toMatch(/^img_/);
		expect(item.size).toBeNull();
		expect(item.tags).toEqual([]);
		expect(vault.images[0].id).toBe(item.id);
		expect(vault.meta.revision).toBe(base.meta.revision + 1);
		expect(vault.meta.updatedAt).toBe('2026-01-01T00:00:00Z');
	});

	it('批量添加：全部置顶、order 唯一且按输入顺序、revision 只自增一次', () => {
		const base = emptyVault();
		const { vault, items } = addImages(
			base,
			[
				{ name: 'A', url: 'https://a.com/a.png', category: 'uncategorized' },
				{ name: 'B', url: 'https://a.com/b.png', category: 'uncategorized' },
			],
			'2026-01-01T00:00:00Z',
		);
		expect(items).toHaveLength(2);
		expect(vault.images).toHaveLength(2);
		// 输入顺序保留（全部置顶，第二条在前）
		expect(vault.images[0].id).toBe(items[0].id);
		expect(vault.images[1].id).toBe(items[1].id);
		expect(new Set(vault.images.map((i) => i.order)).size).toBe(2);
		expect(vault.meta.revision).toBe(base.meta.revision + 1);
		expect(vault.meta.updatedAt).toBe('2026-01-01T00:00:00Z');
	});

	it('批量添加空数组不改动 vault', () => {
		const base = emptyVault();
		const { vault, items } = addImages(base, []);
		expect(items).toEqual([]);
		expect(vault).toBe(base);
	});

	it('编辑保留 createdAt，刷新 updatedAt；显式 null 可清空字段', () => {
		let { vault } = addImage(emptyVault(), { name: 'A', url: 'https://a.com/a.png', category: 'uncategorized', size: 100 }, '2026-01-01T00:00:00Z');
		const id = vault.images[0].id;
		vault = patchImage(vault, id, { name: 'A2', size: null }, '2026-01-02T00:00:00Z');
		const i = vault.images[0];
		expect(i.name).toBe('A2');
		expect(i.size).toBeNull();
		expect(i.createdAt).toBe('2026-01-01T00:00:00Z');
		expect(i.updatedAt).toBe('2026-01-02T00:00:00Z');
	});

	it('删除返回被删条目，供撤销使用', () => {
		const { vault } = addImage(emptyVault(), { name: 'A', url: 'https://a.com/a.png', category: 'uncategorized' });
		const id = vault.images[0].id;
		const { vault: next, removed } = removeImages(vault, [id]);
		expect(next.images).toHaveLength(0);
		expect(removed[0].id).toBe(id);
	});

	it('收藏切换', () => {
		const { vault } = addImage(emptyVault(), { name: 'A', url: 'https://a.com/a.png', category: 'uncategorized' });
		const id = vault.images[0].id;
		const toggled = toggleFavorite(vault, id);
		expect(toggled.images[0].favorite).toBe(true);
	});
});

describe('分类变更', () => {
	it('新增分类生成唯一 id 与递增 order', () => {
		const { vault, category } = addImageCategory(emptyVault(), 'Banner', '#7C9CF5');
		expect(category.id).toMatch(/^cat_/);
		expect(vault.imageCategories).toHaveLength(2);
	});

	it('重命名与换色', () => {
		const { vault, category } = addImageCategory(emptyVault(), 'Banner', '#7C9CF5');
		const next = patchImageCategory(vault, category.id, { name: '主视觉', color: '#F5A97C' });
		expect(next.imageCategories[1]).toMatchObject({ name: '主视觉', color: '#F5A97C' });
	});

	it('「未分类」不可删除', () => {
		expect(() => removeImageCategory(emptyVault(), 'uncategorized', 'delete')).toThrow(/不可删除/);
	});

	it('转移到指定分类', () => {
		let { vault } = addImageCategory(emptyVault(), 'A', '#7C9CF5');
		const catA = vault.imageCategories[1];
		let state = addImage(vault, { name: 'x', url: 'https://a.com/x.png', category: catA.id });
		vault = state.vault;
		vault = removeImageCategory(vault, catA.id, 'reassign', 'uncategorized').vault;
		expect(vault.imageCategories).toHaveLength(1);
		expect(vault.images[0].category).toBe('uncategorized');
	});

	it('一并删除条目', () => {
		let { vault } = addImageCategory(emptyVault(), 'A', '#7C9CF5');
		const catA = vault.imageCategories[1];
		vault = addImage(vault, { name: 'x', url: 'https://a.com/x.png', category: catA.id }).vault;
		const { vault: next, removedImages } = removeImageCategory(vault, catA.id, 'delete');
		expect(next.images).toHaveLength(0);
		expect(removedImages).toHaveLength(1);
	});

	it('删除默认分类时回退默认值为「未分类」', () => {
		let { vault } = addImageCategory(emptyVault(), 'A', '#7C9CF5');
		const catA = vault.imageCategories[1];
		vault = { ...vault, settings: { ...vault.settings, defaultImageCategory: catA.id } };
		vault = removeImageCategory(vault, catA.id, 'uncategorized').vault;
		expect(vault.settings.defaultImageCategory).toBe('uncategorized');
	});
});

describe('touch', () => {
	it('不修改原对象，只推进元信息', () => {
		const base = emptyVault();
		const next = touch(base, '2026-01-01T00:00:00Z');
		expect(base.meta.revision).toBe(0);
		expect(next.meta.revision).toBe(1);
	});
});

describe('文件条目变更', () => {
	it('新增文件条目、字段齐全', () => {
		const base = emptyVault();
		const { vault, item } = addFile(base, { name: 'utils.js', url: 'https://a.com/utils.js', category: 'js', openMode: 'preview' }, '2026-01-01T00:00:00Z');
		expect(item.id).toMatch(/^file_/);
		expect(item.openMode).toBe('preview');
		expect(item.size).toBeNull();
		expect(vault.files[0].id).toBe(item.id);
		expect(vault.meta.revision).toBe(base.meta.revision + 1);
	});

	it('编辑与删除、收藏', () => {
		const { vault } = addFile(emptyVault(), { name: 'a.md', url: 'https://a.com/a.md', category: 'md', openMode: 'preview' });
		const id = vault.files[0].id;
		const patched = patchFile(vault, id, { name: 'b.md', openMode: 'external' });
		expect(patched.files[0]).toMatchObject({ name: 'b.md', openMode: 'external' });
		const { vault: next, removed } = removeFiles(patched, [id]);
		expect(next.files).toHaveLength(0);
		expect(removed[0].id).toBe(id);
	});

	it('收藏切换', () => {
		const { vault } = addFile(emptyVault(), { name: 'a', url: 'https://a.com/a.js', category: 'js', openMode: 'preview' });
		expect(toggleFileFavorite(vault, vault.files[0].id).files[0].favorite).toBe(true);
	});

	it('批量添加文件：全部置顶、order 唯一、revision 只自增一次、openMode 保留', () => {
		const base = emptyVault();
		const { vault, items } = addFiles(
			base,
			[
				{ name: 'A', url: 'https://a.com/a.pdf', category: 'pdf', openMode: 'external' },
				{ name: 'B', url: 'https://a.com/b.mp4', category: 'video', openMode: 'preview' },
			],
			'2026-01-01T00:00:00Z',
		);
		expect(items).toHaveLength(2);
		expect(vault.files).toHaveLength(2);
		expect(vault.files[0].id).toBe(items[0].id);
		expect(vault.files[1].id).toBe(items[1].id);
		expect(items[0].openMode).toBe('external');
		expect(items[1].openMode).toBe('preview');
		expect(new Set(vault.files.map((f) => f.order)).size).toBe(2);
		expect(vault.meta.revision).toBe(base.meta.revision + 1);
	});

	it('批量添加文件空数组不改动 vault', () => {
		const base = emptyVault();
		const { vault, items } = addFiles(base, []);
		expect(items).toEqual([]);
		expect(vault).toBe(base);
	});
});

describe('文件分类变更', () => {
	it('追加自定义分类（builtin:false）', () => {
		const { vault, category } = addFileCategory(emptyVault(), '配置', 'preview');
		expect(category.builtin).toBe(false);
		expect(category.openMode).toBe('preview');
		expect(vault.fileCategories.at(-1)?.id).toBe(category.id);
	});

	it('内置分类不可删除', () => {
		expect(() => removeFileCategory(emptyVault(), 'js')).toThrow(/不可删除/);
	});

	it('删除自定义分类连带删除其下条目', () => {
		let { vault } = addFileCategory(emptyVault(), 'X', 'preview');
		const catX = vault.fileCategories.at(-1)!;
		vault = addFile(vault, { name: 'x', url: 'https://a.com/x', category: catX.id, openMode: 'preview' }).vault;
		const { vault: next, removedFiles } = removeFileCategory(vault, catX.id);
		expect(next.files).toHaveLength(0);
		expect(removedFiles).toHaveLength(1);
	});
});

describe('拖拽排序', () => {
	function threeImages() {
		const { vault: v1, item: a } = addImage(emptyVault(), { name: 'A', url: 'https://a.com/a.png', category: 'uncategorized' });
		const { vault: v2, item: b } = addImage(v1, { name: 'B', url: 'https://a.com/b.png', category: 'uncategorized' });
		const { vault: v3 } = addImage(v2, { name: 'C', url: 'https://a.com/c.png', category: 'uncategorized' });
		return { vault: v3, a, b };
	}

	it('把第一项拖到末尾', () => {
		const { vault, a } = threeImages();
		const ids = [...vault.images].sort((x, y) => (x.order ?? 0) - (y.order ?? 0)).map((i) => i.id);
		const next = reorderImages(vault, a.id, ids[ids.length - 1]);
		const ordered = [...next.images].sort((x, y) => (x.order ?? 0) - (y.order ?? 0)).map((i) => i.name);
		expect(ordered).toEqual(['B', 'C', 'A']);
		expect(next.images.every((i) => i.order != null)).toBe(true);
	});

	it('相同 id 不产生变更', () => {
		const { vault, a } = threeImages();
		const next = reorderImages(vault, a.id, a.id);
		expect(next.meta.revision).toBe(vault.meta.revision);
	});

	it('文件排序同理', () => {
		let { vault } = addFile(emptyVault(), { name: '1', url: 'https://a.com/1', category: 'txt', openMode: 'preview' });
		const first = vault.files[0].id;
		vault = addFile(vault, { name: '2', url: 'https://a.com/2', category: 'txt', openMode: 'preview' }).vault;
		const second = vault.files[0].id;
		const next = reorderFiles(vault, second, first);
		const ordered = [...next.files].sort((x, y) => (x.order ?? 0) - (y.order ?? 0)).map((f) => f.name);
		expect(ordered).toEqual(['2', '1']);
	});
});

describe('图片元信息回填', () => {
	it('补齐尺寸与格式，且不推进 revision / updatedAt', () => {
		const { vault } = addImage(emptyVault(), { name: 'A', url: 'https://a.com/a.png', category: 'uncategorized' }, '2026-01-01T00:00:00Z');
		const id = vault.images[0].id;
		const next = fillImageMeta(vault, id, { width: 1920, height: 1080, format: 'png' });
		const i = next.images[0];
		expect(i.width).toBe(1920);
		expect(i.height).toBe(1080);
		expect(i.format).toBe('png');
		expect(next.meta.revision).toBe(vault.meta.revision);
		expect(next.meta.updatedAt).toBe(vault.meta.updatedAt);
		expect(i.updatedAt).toBe(vault.images[0].updatedAt);
	});

	it('仅回填提供的字段，其余条目不受影响', () => {
		const { vault: v1 } = addImage(emptyVault(), { name: 'A', url: 'https://a.com/a.png', category: 'uncategorized' }, '2026-01-01T00:00:00Z');
		const { vault: v2, item: b } = addImage(v1, { name: 'B', url: 'https://a.com/b.webp', category: 'uncategorized' }, '2026-01-01T00:00:00Z');
		const next = fillImageMeta(v2, b.id, { width: 800 });
		expect(next.images[0].width).toBe(800);
		expect(next.images[0].height).toBeNull();
		expect(next.images[1].width).toBeNull();
	});
});

describe('条目复制', () => {
	it('复制图片：新 id、名称加副本后缀、置顶、字段保留', () => {
		const { vault } = addImage(emptyVault(), { name: 'Banner', url: 'https://a.com/b.png', category: 'uncategorized', size: 100, favorite: true }, '2026-01-01T00:00:00Z');
		const id = vault.images[0].id;
		const next = duplicateImage(vault, id, '2026-01-02T00:00:00Z');
		expect(next.images).toHaveLength(2);
		const copy = next.images[0];
		expect(copy.id).not.toBe(id);
		expect(copy.id).toMatch(/^img_/);
		expect(copy.name).toBe('Banner 副本');
		expect(copy.url).toBe('https://a.com/b.png');
		expect(copy.size).toBe(100);
		expect(copy.favorite).toBe(false);
		expect(copy.createdAt).toBe('2026-01-02T00:00:00Z');
		expect(next.meta.revision).toBe(vault.meta.revision + 1);
	});

	it('复制文件同理，openMode 保留', () => {
		const { vault } = addFile(emptyVault(), { name: 'Note', url: 'https://a.com/n.md', category: 'md', openMode: 'preview' }, '2026-01-01T00:00:00Z');
		const id = vault.files[0].id;
		const next = duplicateFile(vault, id, '2026-01-02T00:00:00Z');
		const copy = next.files[0];
		expect(copy.id).toMatch(/^file_/);
		expect(copy.name).toBe('Note 副本');
		expect(copy.openMode).toBe('preview');
	});

	it('复制不存在的 id 不产生变更', () => {
		const base = emptyVault();
		expect(duplicateImage(base, 'img_nope')).toBe(base);
	});
});
