import { describe, expect, it } from 'vitest';
import { emptyVault, parseVault } from '../models/vault';
import { readDraft, saveLocal } from './storage';

function memoryDisk(initial: string | null = null) {
	let raw = initial;
	return {
		getItem: (_key: string) => raw,
		setItem: (_key: string, value: string) => {
			raw = value;
		},
	};
}

describe('LinkVault 本地数据', () => {
	it('首次打开不写盘；导入后可恢复完整草稿和脏标记', () => {
		const disk = memoryDisk();
		const first = readDraft(disk);
		expect(first.dirty).toBe(false);
		expect(disk.getItem('')).toBeNull();
		const saved = saveLocal(disk, first.vault);
		expect(readDraft(disk)).toEqual(saved);
		expect(saved.dirty).toBe(true);
	});

	it('保留同版本扩展字段', () => {
		const vault = emptyVault();
		vault.meta.customLabel = '个人资源库';
		expect(parseVault(JSON.stringify(vault)).meta.customLabel).toBe('个人资源库');
	});

	it('损坏记录不被静默覆盖', () => {
		const disk = memoryDisk('{broken');
		expect(() => readDraft(disk)).toThrow();
		expect(disk.getItem('')).toBe('{broken');
	});

	it('拒绝未来版本', () => {
		expect(() =>
			parseVault(
				JSON.stringify({
					...emptyVault(),
					schemaVersion: 2,
				}),
			),
		).toThrow();
	});

	it('拒绝重复分类 ID 和悬空引用', () => {
		const vault = emptyVault();
		vault.imageCategories.push({ ...vault.imageCategories[0] });
		expect(() => parseVault(JSON.stringify(vault))).toThrow(/重复 ID/);
		vault.imageCategories.pop();
		vault.settings.defaultImageCategory = 'missing';
		expect(() => parseVault(JSON.stringify(vault))).toThrow(/分类不存在/);
	});

	it('文件链接不接受可执行协议', () => {
		const vault = emptyVault();
		vault.files.push({
			id: 'file_test',
			name: '测试',
			category: 'txt',
			createdAt: vault.meta.createdAt,
			updatedAt: vault.meta.updatedAt,
			url: 'javascript:void(0)',
			openMode: 'external',
		});
		expect(() => parseVault(JSON.stringify(vault))).toThrow(/HTTP\(S\)/);
	});
});
