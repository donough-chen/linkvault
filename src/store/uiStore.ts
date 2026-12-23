import { create } from 'zustand';
import type { FileItem } from '../models/vault';
import { recordVisit } from '../services/recent';
import { useVisitStatsStore } from './visitStatsStore';

interface UiState {
	previewFile: FileItem | null;
	openPreview(file: FileItem): void;
	closePreview(): void;
	settingsOpen: boolean;
	openSettings(): void;
	closeSettings(): void;
	linkCheckerOpen: boolean;
	openLinkChecker(): void;
	closeLinkChecker(): void;
	duplicateCheckerOpen: boolean;
	openDuplicateChecker(): void;
	closeDuplicateChecker(): void;
	addRequest: 'image' | 'file' | null;
	requestAdd(kind: 'image' | 'file'): void;
	consumeAdd(): void;
}

/** 跨页面的轻量 UI 状态：全局预览弹窗与设置抽屉。 */
export const useUiStore = create<UiState>((set) => ({
	previewFile: null,
	openPreview: (file) => {
		try {
			const d = typeof localStorage === 'undefined' ? null : localStorage;
			recordVisit(d, 'file', file.id);
			useVisitStatsStore.getState().record(file.id);
		} catch {
			// 忽略写入失败，不影响预览
		}
		set({ previewFile: file });
	},
	closePreview: () => set({ previewFile: null }),
	settingsOpen: false,
	openSettings: () => set({ settingsOpen: true }),
	closeSettings: () => set({ settingsOpen: false }),
	linkCheckerOpen: false,
	openLinkChecker: () => set({ linkCheckerOpen: true }),
	closeLinkChecker: () => set({ linkCheckerOpen: false }),
	duplicateCheckerOpen: false,
	openDuplicateChecker: () => set({ duplicateCheckerOpen: true }),
	closeDuplicateChecker: () => set({ duplicateCheckerOpen: false }),
	addRequest: null,
	requestAdd: (kind) => set({ addRequest: kind }),
	consumeAdd: () => set({ addRequest: null }),
}));
