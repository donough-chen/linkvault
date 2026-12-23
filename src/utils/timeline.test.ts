import { describe, expect, it } from 'vitest';
import { groupByTime, timeBucket } from './timeline';

const now = new Date('2026-12-23T12:00:00Z');

describe('timeline 时间分桶', () => {
	it('timeBucket 分桶正确', () => {
		expect(timeBucket('2026-12-23T08:00:00Z', now)).toBe('today');
		expect(timeBucket('2026-12-22T08:00:00Z', now)).toBe('yesterday');
		expect(timeBucket('2026-12-19T08:00:00Z', now)).toBe('week');
		expect(timeBucket('2026-12-01T08:00:00Z', now)).toBe('month');
		expect(timeBucket('2026-10-01T08:00:00Z', now)).toBe('earlier');
	});

	it('groupByTime 保持顺序并过滤空桶', () => {
		const items = [
			{ id: 'a', at: '2026-10-01T00:00:00Z' },
			{ id: 'b', at: '2026-12-23T00:00:00Z' },
			{ id: 'c', at: '2026-12-22T00:00:00Z' },
		];
		const groups = groupByTime(items, (i) => i.at, now);
		expect(groups.map((g) => g.bucket)).toEqual(['today', 'yesterday', 'earlier']);
		expect(groups[0].items.map((i) => i.id)).toEqual(['b']);
		expect(groups[2].items.map((i) => i.id)).toEqual(['a']);
	});
});
