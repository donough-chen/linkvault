import type { Vault } from '../models/vault';
import type { GistResponse } from './gist';

export const GIST_FILENAME = 'linkvault.json';
export const GIST_DESCRIPTION = 'LinkVault Data';

export type SyncDecision = 'push' | 'pull' | 'conflict' | 'up-to-date';

export interface SyncDecisionInput {
	dirty: boolean;
	snapshotUpdatedAt: string | null;
	remoteUpdatedAt: string;
	localHasData: boolean;
	remoteHasData: boolean;
}

/**
 * 三方比对决策：本地 dirty / 远端 updatedAt / 上次同步快照。
 * 返回下一步动作，具体 fetch/push 由调用方执行。
 */
export function decideSync(input: SyncDecisionInput): SyncDecision {
	if (input.snapshotUpdatedAt === null) {
		// 首次同步
		if (input.localHasData && input.remoteHasData) return 'conflict';
		if (input.remoteHasData) return 'pull';
		if (input.localHasData) return 'push';
		return 'up-to-date';
	}
	if (input.remoteUpdatedAt === input.snapshotUpdatedAt) {
		return input.dirty ? 'push' : 'up-to-date';
	}
	return input.dirty ? 'conflict' : 'pull';
}

/** 从 Gist 响应中取出 vault JSON 内容；缺失或截断时返回 null。 */
export function extractVaultContent(gist: GistResponse): string | null {
	const file = gist.files[GIST_FILENAME];
	if (!file || file.truncated) return null;
	return file.content ?? null;
}

export function hasData(vault: Vault): boolean {
	return vault.images.length > 0 || vault.files.length > 0;
}

/** 计算变更摘要，用于冲突提示。 */
export function summarizeVault(vault: Vault): string {
	const fav = vault.images.filter((i) => i.favorite).length + vault.files.filter((f) => f.favorite).length;
	return `${vault.images.length} 张图片 · ${vault.files.length} 个文件 · revision ${vault.meta.revision}`;
}
