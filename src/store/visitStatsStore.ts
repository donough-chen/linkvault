import { create } from 'zustand';
import { readVisitCounts, recordItemVisit, type VisitCounts } from '../services/visitStats';

interface VisitStatsState {
	counts: VisitCounts;
	record(id: string): void;
}

function disk() {
	return typeof localStorage === 'undefined' ? null : localStorage;
}

/** 条目打开次数（本地统计），供「常用」排序使用。 */
export const useVisitStatsStore = create<VisitStatsState>((set) => ({
	counts: readVisitCounts(disk()),
	record: (id) => {
		set({ counts: recordItemVisit(disk(), id) });
	},
}));
