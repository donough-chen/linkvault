import { z } from 'zod';

export const CONFIG_KEY = 'linkvault:config:v1';
export const SNAPSHOT_KEY = 'linkvault:snapshot:v1';
export const ONBOARDED_KEY = 'linkvault:onboarded:v1';

type Disk = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const configSchema = z.object({
	token: z.string().min(1),
	gistId: z.string().min(1),
	autoSync: z.boolean().default(false),
});

export type ConnectionConfig = z.infer<typeof configSchema>;

export function readConfig(disk: Disk, key: string = CONFIG_KEY): ConnectionConfig | null {
	const raw = disk.getItem(key);
	if (!raw) return null;
	try {
		return configSchema.parse(JSON.parse(raw));
	} catch {
		return null;
	}
}

export function saveConfig(disk: Disk, config: ConnectionConfig, key: string = CONFIG_KEY): void {
	disk.setItem(key, JSON.stringify(config));
}

export function clearConfig(disk: Disk, key: string = CONFIG_KEY): void {
	disk.removeItem(key);
}

const snapshotSchema = z.object({
	updatedAt: z.string(),
	revision: z.number().int().nonnegative(),
	at: z.string(),
});

export type Snapshot = z.infer<typeof snapshotSchema>;

export function readSnapshot(disk: Disk, key: string = SNAPSHOT_KEY): Snapshot | null {
	const raw = disk.getItem(key);
	if (!raw) return null;
	try {
		return snapshotSchema.parse(JSON.parse(raw));
	} catch {
		return null;
	}
}

export function saveSnapshot(disk: Disk, snapshot: Snapshot, key: string = SNAPSHOT_KEY): void {
	disk.setItem(key, JSON.stringify(snapshot));
}

export function isOnboarded(disk: Disk): boolean {
	return disk.getItem(ONBOARDED_KEY) === '1';
}

export function markOnboarded(disk: Disk): void {
	disk.setItem(ONBOARDED_KEY, '1');
}
