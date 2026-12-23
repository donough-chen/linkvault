import { describe, expect, it } from 'vitest';
import { emptyVault } from './vault';
import { addFile, addImage } from './mutations';
import { searchVault } from './search';

function sample() {
	let v = emptyVault();
	v = addImage(v, { name: 'Banner-主视觉', url: 'https://a.com/banner.png', category: 'uncategorized', tags: ['官网'], format: 'png' }).vault;
	v = addImage(v, { name: '图标', url: 'https://a.com/icon.svg', category: 'uncategorized', tags: ['官网'], format: 'svg' }).vault;
	v = addFile(v, { name: 'utils.js', url: 'https://a.com/utils.js', category: 'js', openMode: 'preview', format: 'js', tags: ['工具'] }).vault;
	return v;
}

describe('全局搜索', () => {
	it('空查询返回空', () => {
		expect(searchVault(emptyVault(), '   ').total).toBe(0);
	});

	it('按名称跨图片匹配', () => {
		const r = searchVault(sample(), 'banner');
		expect(r.images).toHaveLength(1);
		expect(r.images[0].item.name).toBe('Banner-主视觉');
	});

	it('多关键词 AND 匹配', () => {
		const r = searchVault(sample(), '官网 banner');
		expect(r.total).toBeGreaterThan(0);
		expect(r.images.every((h) => h.item.tags?.includes('官网'))).toBe(true);
	});

	it('#tag 搜标签，仅命中文件', () => {
		const r = searchVault(sample(), '#工具');
		expect(r.files).toHaveLength(1);
		expect(r.files[0].item.name).toBe('utils.js');
		expect(r.images).toHaveLength(0);
	});

	it('名称完全匹配排序靠前', () => {
		let v = sample();
		v = addFile(v, { name: 'utils', url: 'https://a.com/utils', category: 'txt', openMode: 'preview', format: 'txt' }).vault;
		const r = searchVault(v, 'utils');
		expect(r.files[0].item.name).toBe('utils');
	});

	it('URL 命中', () => {
		const r = searchVault(sample(), 'icon.svg');
		expect(r.images[0].item.name).toBe('图标');
	});

	it('无结果', () => {
		expect(searchVault(sample(), '不存在的词').total).toBe(0);
	});
});
