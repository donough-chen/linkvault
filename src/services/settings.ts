import { z } from 'zod';

export const CONFIG_KEY = 'linkvault:config:v1';
export const SNAPSHOT_KEY = 'linkvault:snapshot:v1';
export const ONBOARDED_KEY = 'linkvault:onboarded:v1';

type Disk = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const configSchema = z.object({
	token: z.string().min(1),
	gistId: z.string().min(1),
	autoSync: z.boolean().default(false),
});

export type ConnectionConfig = z.infer<typeof configSchema>;

export function readConfig(disk: Disk): ConnectionConfig | null {
	const raw = disk.getItem(CONFIG_KEY);
	if (!raw) return null;
	try {
		return configSchema.parse(JSON.parse(raw));
	} catch {
		return null;
	}
}

export function saveConfig(disk: Disk, config: ConnectionConfig): void {
	disk.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function clearConfig(disk: Disk): void {
	disk.removeItem(CONFIG_KEY);
}

const snapshotSchema = z.object({
	updatedAt: z.string(),
	revision: z.number().int().nonnegative(),
	at: z.string(),
});

export type Snapshot = z.infer<typeof snapshotSchema>;

export function readSnapshot(disk: Disk): Snapshot | null {
	const raw = disk.getItem(SNAPSHOT_KEY);
	if (!raw) return null;
	try {
		return snapshotSchema.parse(JSON.parse(raw));
	} catch {
		return null;
	}
}

export function saveSnapshot(disk: Disk, snapshot: Snapshot): void {
	disk.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
}

export function isOnboarded(disk: Disk): boolean {
	return disk.getItem(ONBOARDED_KEY) === '1';
}

export function markOnboarded(disk: Disk): void {
	disk.setItem(ONBOARDED_KEY, '1');
}
