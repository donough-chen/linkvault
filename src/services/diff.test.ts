import { describe, expect, it } from 'vitest';
import { diffHasChanges, diffVault } from './diff';
import { emptyVault } from '../models/vault';

describe('diffVault', () => {
	it('识别本机独有与云端独有', () => {
		const local = emptyVault();
		const remote = emptyVault();
		local.images = [{ id: 'img_a', url: 'https://a/1.png', name: 'A', category: 'uncategorized', createdAt: '', updatedAt: '' }];
		remote.images = [{ id: 'img_b', url: 'https://a/2.png', name: 'B', category: 'uncategorized', createdAt: '', updatedAt: '' }];

		const diff = diffVault(local, remote);
		expect(diff.images.localOnly.map((i) => i.id)).toEqual(['img_a']);
		expect(diff.images.remoteOnly.map((i) => i.id)).toEqual(['img_b']);
		expect(diff.images.changed).toEqual([]);
		expect(diffHasChanges(diff)).toBe(true);
	});

	it('识别已修改条目', () => {
		const local = emptyVault();
		const remote = emptyVault();
		local.images = [{ id: 'img_a', url: 'https://a/1.png', name: '改名', category: 'uncategorized', createdAt: '', updatedAt: '' }];
		remote.images = [{ id: 'img_a', url: 'https://a/1.png', name: '原名', category: 'uncategorized', createdAt: '', updatedAt: '' }];

		const diff = diffVault(local, remote);
		expect(diff.images.changed.map((c) => c.name)).toEqual(['改名']);
		expect(diff.images.localOnly).toEqual([]);
		expect(diff.images.remoteOnly).toEqual([]);
	});

	it('相同数据无差异', () => {
		const local = emptyVault();
		const remote = emptyVault();
		const img = { id: 'img_a', url: 'https://a/1.png', name: 'A', category: 'uncategorized', createdAt: '', updatedAt: '' };
		local.images = [img];
		remote.images = [img];

		expect(diffHasChanges(diffVault(local, remote))).toBe(false);
	});
});
