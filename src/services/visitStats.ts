import { z } from 'zod';

const KEY = 'linkvault:visits:v1';

const schema = z.record(z.string(), z.number().int().nonnegative());

export type VisitCounts = Record<string, number>;

type Disk = Pick<Storage, 'getItem' | 'setItem'>;

/** 读取条目累计打开次数（本地统计，不写入 vault）。 */
export function readVisitCounts(disk: Disk | null): VisitCounts {
	if (!disk) return {};
	const raw = disk.getItem(KEY);
	if (!raw) return {};
	try {
		return schema.parse(JSON.parse(raw));
	} catch {
		return {};
	}
}

/** 记录一次打开：对应条目计数 +1，返回最新统计。 */
export function recordItemVisit(disk: Disk | null, id: string): VisitCounts {
	if (!disk) return readVisitCounts(disk);
	const counts = readVisitCounts(disk);
	const next = { ...counts, [id]: (counts[id] ?? 0) + 1 };
	disk.setItem(KEY, JSON.stringify(next));
	return next;
}
