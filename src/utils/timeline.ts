export type TimeBucket = 'today' | 'yesterday' | 'week' | 'month' | 'earlier';

const DAY = 24 * 60 * 60 * 1000;

/** 按「今天 / 昨天 / 本周 / 本月 / 更早」分桶。 */
export function timeBucket(iso: string, now = new Date()): TimeBucket {
	const t = new Date(iso).getTime();
	const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
	if (t >= startOfToday) return 'today';
	if (t >= startOfToday - DAY) return 'yesterday';
	if (t >= startOfToday - 7 * DAY) return 'week';
	if (t >= startOfToday - 30 * DAY) return 'month';
	return 'earlier';
}

export const BUCKET_LABELS: Record<TimeBucket, string> = {
	today: '今天',
	yesterday: '昨天',
	week: '本周',
	month: '本月',
	earlier: '更早',
};

const BUCKET_ORDER: TimeBucket[] = ['today', 'yesterday', 'week', 'month', 'earlier'];

export interface TimelineGroup<T> {
	bucket: TimeBucket;
	label: string;
	items: T[];
}

/** 按时间桶分组（保持输入顺序，桶按时间近→远排序）。 */
export function groupByTime<T>(items: T[], getTime: (item: T) => string, now = new Date()): TimelineGroup<T>[] {
	const map = new Map<TimeBucket, T[]>();
	for (const it of items) {
		const b = timeBucket(getTime(it), now);
		if (!map.has(b)) map.set(b, []);
		map.get(b)!.push(it);
	}
	return BUCKET_ORDER.filter((b) => map.has(b)).map((b) => ({ bucket: b, label: BUCKET_LABELS[b], items: map.get(b)! }));
}
