import { describe, expect, it } from 'vitest';
import { emptyVault } from '../models/vault';
import { addFile, addImage } from '../models/mutations';
import { computeStats } from './stats';

describe('computeStats', () => {
	it('空库各项为 0', () => {
		const s = computeStats(emptyVault());
		expect(s.images).toBe(0);
		expect(s.files).toBe(0);
		expect(s.totalSize).toBe(0);
		expect(s.imageCategories).toEqual([]);
		expect(s.fileCategories).toEqual([]);
	});

	it('汇总数量、收藏、总大小与分类分布', () => {
		let { vault } = addImage(emptyVault(), { name: 'A', url: 'https://a.com/a.png', category: 'uncategorized', size: 1000, favorite: true });
		const { vault: v2 } = addImage(vault, { name: 'B', url: 'https://a.com/b.png', category: 'uncategorized' });
		const { vault: v3 } = addFile(v2, { name: 'C', url: 'https://a.com/c.txt', category: 'txt', size: 500, openMode: 'preview' });
		vault = v3;

		const s = computeStats(vault);
		expect(s.images).toBe(2);
		expect(s.files).toBe(1);
		expect(s.favoriteImages).toBe(1);
		expect(s.favoriteFiles).toBe(0);
		expect(s.imageSize).toBe(1000);
		expect(s.fileSize).toBe(500);
		expect(s.imageSizeMissing).toBe(1);
		expect(s.fileSizeMissing).toBe(0);
		expect(s.totalSize).toBe(1500);
		expect(s.imageCategories).toEqual([{ id: 'uncategorized', name: '未分类', count: 2, size: 1000 }]);
		expect(s.fileCategories).toEqual([{ id: 'txt', name: 'TXT', count: 1, size: 500 }]);
	});
});
