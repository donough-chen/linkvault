import { describe, expect, it } from 'vitest';
import { duplicateCount, findDuplicates } from './duplicates';
import { emptyVault } from '../models/vault';

describe('findDuplicates', () => {
	it('找出重复 URL 的分组', () => {
		const vault = emptyVault();
		vault.images = [
			{ id: 'img_1', url: 'https://a.com/1.png', name: 'A', category: 'uncategorized', createdAt: '', updatedAt: '' },
			{ id: 'img_2', url: 'https://a.com/1.png', name: 'A2', category: 'uncategorized', createdAt: '', updatedAt: '' },
			{ id: 'img_3', url: 'https://a.com/2.png', name: 'B', category: 'uncategorized', createdAt: '', updatedAt: '' },
		];
		const d = findDuplicates(vault);
		expect(d.images).toHaveLength(1);
		expect(d.images[0].items.map((i) => i.id)).toEqual(['img_1', 'img_2']);
		expect(duplicateCount(d)).toBe(1);
	});

	it('无重复返回空', () => {
		const vault = emptyVault();
		vault.files = [
			{ id: 'file_1', url: 'https://a.com/x', name: 'X', category: 'txt', openMode: 'preview', createdAt: '', updatedAt: '' },
			{ id: 'file_2', url: 'https://a.com/y', name: 'Y', category: 'txt', openMode: 'preview', createdAt: '', updatedAt: '' },
		];
		expect(duplicateCount(findDuplicates(vault))).toBe(0);
	});
});
