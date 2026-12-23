import { describe, expect, it } from 'vitest';
import { clearRecent, clearSearches, readRecent, recordSearch, recordVisit } from './recent';

type Disk = Pick<Storage, 'getItem' | 'setItem'>;

function makeDisk(): Disk {
	const store = new Map<string, string>();
	return {
		getItem: (k) => store.get(k) ?? null,
		setItem: (k, v) => {
			store.set(k, v);
		},
	};
}

describe('recent 搜索历史与最近访问', () => {
	it('空 / null 磁盘返回空，非法内容容错', () => {
		expect(readRecent(null)).toEqual({ searches: [], visits: [] });
		const disk = makeDisk();
		expect(readRecent(disk)).toEqual({ searches: [], visits: [] });
		disk.setItem('linkvault:recent:v1', 'not-json');
		expect(readRecent(disk)).toEqual({ searches: [], visits: [] });
	});

	it('搜索词去重、最新在前、限量', () => {
		const disk = makeDisk();
		recordSearch(disk, 'banner');
		recordSearch(disk, 'icon');
		const r = recordSearch(disk, 'banner');
		expect(r.searches).toEqual(['banner', 'icon']);
	});

	it('访问记录同条目去重、最新在前', () => {
		const disk = makeDisk();
		recordVisit(disk, 'image', 'img_1');
		recordVisit(disk, 'file', 'file_1');
		const r = recordVisit(disk, 'image', 'img_1');
		expect(r.visits).toHaveLength(2);
		expect(r.visits[0]).toMatchObject({ kind: 'image', id: 'img_1' });
		expect(r.visits[1]).toMatchObject({ kind: 'file', id: 'file_1' });
	});

	it('清空搜索保留访问，清空全部保留空', () => {
		const disk = makeDisk();
		recordSearch(disk, 'a');
		recordVisit(disk, 'file', 'f');
		const r1 = clearSearches(disk);
		expect(r1.searches).toEqual([]);
		expect(r1.visits).toHaveLength(1);
		const r2 = clearRecent(disk);
		expect(r2).toEqual({ searches: [], visits: [] });
	});
});
