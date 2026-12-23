import { z } from 'zod';

const RECENT_KEY = 'linkvault:recent:v1';
const MAX_SEARCHES = 8;
const MAX_VISITS = 10;

const visitSchema = z.object({
	kind: z.enum(['image', 'file']),
	id: z.string(),
	at: z.string(),
});

const recentSchema = z.object({
	searches: z.array(z.string()),
	visits: z.array(visitSchema),
});

export type Visit = z.infer<typeof visitSchema>;

export interface Recent {
	searches: string[];
	visits: Visit[];
}

type Disk = Pick<Storage, 'getItem' | 'setItem'>;

const empty: Recent = { searches: [], visits: [] };

/** 读取搜索历史与最近访问（本地持久化，不写入 vault）。 */
export function readRecent(disk: Disk | null): Recent {
	if (!disk) return empty;
	const raw = disk.getItem(RECENT_KEY);
	if (!raw) return empty;
	try {
		return recentSchema.parse(JSON.parse(raw));
	} catch {
		return empty;
	}
}

function write(disk: Disk, recent: Recent): void {
	disk.setItem(RECENT_KEY, JSON.stringify(recent));
}

/** 记录一次搜索词：去重、最新在前、限量。 */
export function recordSearch(disk: Disk | null, term: string): Recent {
	const t = term.trim();
	if (!t || !disk) return readRecent(disk);
	const cur = readRecent(disk);
	const searches = [t, ...cur.searches.filter((s) => s !== t)].slice(0, MAX_SEARCHES);
	const next = { ...cur, searches };
	write(disk, next);
	return next;
}

/** 记录一次访问：同条目去重、最新在前、限量。 */
export function recordVisit(disk: Disk | null, kind: 'image' | 'file', id: string): Recent {
	if (!disk) return readRecent(disk);
	const cur = readRecent(disk);
	const visits = [
		{ kind, id, at: new Date().toISOString() },
		...cur.visits.filter((v) => !(v.kind === kind && v.id === id)),
	].slice(0, MAX_VISITS);
	const next = { ...cur, visits };
	write(disk, next);
	return next;
}

/** 删除单条搜索历史。 */
export function removeSearch(disk: Disk | null, term: string): Recent {
	const cur = readRecent(disk);
	const next = { ...cur, searches: cur.searches.filter((s) => s !== term) };
	if (disk) write(disk, next);
	return next;
}

/** 清空搜索历史。 */
export function clearSearches(disk: Disk | null): Recent {
	const cur = readRecent(disk);
	const next = { ...cur, searches: [] };
	if (disk) write(disk, next);
	return next;
}

/** 清空全部历史与访问记录。 */
export function clearRecent(disk: Disk | null): Recent {
	if (disk) disk.setItem(RECENT_KEY, JSON.stringify(empty));
	return empty;
}
