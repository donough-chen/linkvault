import { describe, expect, it } from 'vitest';
import { readVisitCounts, recordItemVisit } from './visitStats';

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

describe('visitStats 打开次数统计', () => {
	it('空 / null 磁盘返回空，累加计数', () => {
		expect(readVisitCounts(null)).toEqual({});
		const disk = makeDisk();
		expect(recordItemVisit(disk, 'img_1')).toEqual({ img_1: 1 });
		expect(recordItemVisit(disk, 'img_1')).toEqual({ img_1: 2 });
		expect(recordItemVisit(disk, 'file_2')).toEqual({ img_1: 2, file_2: 1 });
	});

	it('非法内容容错', () => {
		const disk = makeDisk();
		disk.setItem('linkvault:visits:v1', 'oops');
		expect(readVisitCounts(disk)).toEqual({});
	});
});
