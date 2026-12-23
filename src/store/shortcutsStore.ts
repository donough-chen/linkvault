import { create } from 'zustand';
import { DEFAULT_SHORTCUTS, readShortcuts, saveShortcuts, type ShortcutConfig } from '../services/shortcuts';

interface ShortcutsState {
	config: ShortcutConfig;
	update(patch: Partial<ShortcutConfig>): void;
	reset(): void;
}

function disk() {
	return typeof localStorage === 'undefined' ? null : localStorage;
}

/** 快捷键配置（本地持久化）。 */
export const useShortcutsStore = create<ShortcutsState>((set, get) => ({
	config: readShortcuts(disk()),
	update: (patch) => {
		const next = { ...get().config, ...patch };
		saveShortcuts(disk(), next);
		set({ config: next });
	},
	reset: () => {
		saveShortcuts(disk(), DEFAULT_SHORTCUTS);
		set({ config: DEFAULT_SHORTCUTS });
	},
}));
