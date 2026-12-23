import { describe, expect, it } from 'vitest';
import { newCategoryId, newFileId, newImageId } from './id';

describe('ID 生成', () => {
	it('前缀正确且各不相同', () => {
		const imgs = new Set(Array.from({ length: 100 }, () => newImageId()));
		const files = new Set(Array.from({ length: 100 }, () => newFileId()));
		const cats = new Set(Array.from({ length: 100 }, () => newCategoryId()));
		expect(imgs.size).toBe(100);
		expect([...imgs].every((id) => /^img_[a-z0-9]{10}$/.test(id))).toBe(true);
		expect([...files].every((id) => /^file_[a-z0-9]{10}$/.test(id))).toBe(true);
		expect([...cats].every((id) => /^cat_[a-z0-9]{8}$/.test(id))).toBe(true);
	});
});
