import { create } from 'zustand';
import type { FileItem } from '../models/vault';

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
}

/** 跨页面的轻量 UI 状态：全局预览弹窗与设置抽屉。 */
export const useUiStore = create<UiState>((set) => ({
	previewFile: null,
	openPreview: (file) => set({ previewFile: file }),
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
}));
