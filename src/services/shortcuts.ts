import { z } from 'zod';

const KEY = 'linkvault:shortcuts:v1';

export const shortcutSchema = z.object({
	newItem: z.string().min(1).max(1),
	search: z.string().min(1).max(1),
	switchTab: z.string().min(1).max(1),
});

export type ShortcutConfig = z.infer<typeof shortcutSchema>;

export const DEFAULT_SHORTCUTS: ShortcutConfig = {
	newItem: 'n',
	search: '/',
	switchTab: 'g',
};

type Disk = Pick<Storage, 'getItem' | 'setItem'>;

export function readShortcuts(disk: Disk | null): ShortcutConfig {
	if (!disk) return DEFAULT_SHORTCUTS;
	const raw = disk.getItem(KEY);
	if (!raw) return DEFAULT_SHORTCUTS;
	try {
		return shortcutSchema.parse(JSON.parse(raw));
	} catch {
		return DEFAULT_SHORTCUTS;
	}
}

export function saveShortcuts(disk: Disk | null, config: ShortcutConfig): void {
	if (!disk) return;
	disk.setItem(KEY, JSON.stringify(config));
}
