import { describe, expect, it } from 'vitest';
import type { ImageItem } from '../models/vault';
import { formatBytes, imageMetaLine } from './format';

function item(overrides: Partial<ImageItem> = {}): ImageItem {
	return { id: 'img_x', name: 'x', url: 'https://a.com/x.png', category: 'uncategorized', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', ...overrides };
}

describe('格式化', () => {
	it('字节换算', () => {
		expect(formatBytes(512)).toBe('512 B');
		expect(formatBytes(253952)).toBe('248.0 KB');
		expect(formatBytes(2539520)).toBe('2.4 MB');
		expect(formatBytes(-1)).toBe('—');
	});

	it('元信息行按需省略缺失项', () => {
		expect(imageMetaLine(item({ format: 'png', width: 1920, height: 1080, size: 253952 }))).toBe('PNG · 1920×1080 · 248.0 KB');
		expect(imageMetaLine(item({}))).toBe('');
		expect(imageMetaLine(item({ format: 'svg' }))).toBe('SVG');
	});
});
