import { Loader2 } from 'lucide-react';
import { useSyncStore } from '../../store/syncStore';
import { useVaultStore } from '../../store/vaultStore';
import { useUiStore } from '../../store/uiStore';
import { relativeTime } from '../../utils/format';

export function SyncIndicator() {
	const status = useSyncStore((s) => s.status);
	const lastSyncAt = useSyncStore((s) => s.lastSyncAt);
	const dirty = useVaultStore((s) => s.dirty);
	const openSettings = useUiStore((s) => s.openSettings);

	let cls = 'sync sync--off';
	let label = '未连接 Gist';
	let title = '点击配置同步';

	if (status === 'unconfigured') {
		cls = 'sync sync--off';
		label = '未连接 Gist';
		title = '点击配置同步';
	} else if (status === 'syncing') {
		cls = 'sync sync--syncing';
		label = '正在同步…';
		title = '正在同步';
	} else if (status === 'error') {
		cls = 'sync sync--error';
		label = '同步失败';
		title = '点击查看原因';
	} else if (dirty) {
		cls = 'sync sync--dirty';
		label = '有未同步修改';
		title = '点击同步';
	} else if (status === 'synced') {
		cls = 'sync sync--synced';
		label = `已同步${lastSyncAt ? ` · ${relativeTime(lastSyncAt)}` : ''}`;
		title = '已同步';
	} else if (status === 'idle') {
		cls = 'sync sync--idle';
		label = '已连接 · 待同步';
		title = '点击同步';
	}

	return (
		<button type='button' className={cls} title={title} onClick={openSettings}>
			{status === 'syncing' ? <Loader2 size={14} className='spin' /> : <i />}
			<span className='sync-label'>{label}</span>
		</button>
	);
}
