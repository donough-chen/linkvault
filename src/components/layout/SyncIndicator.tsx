import { Loader2 } from 'lucide-react';
import { useSyncStore } from '../../store/syncStore';
import { useVaultStore } from '../../store/vaultStore';
import { useUiStore } from '../../store/uiStore';
import { useT } from '../../i18n';
import { relativeTime } from '../../utils/format';

export function SyncIndicator() {
	const status = useSyncStore((s) => s.status);
	const lastSyncAt = useSyncStore((s) => s.lastSyncAt);
	const dirty = useVaultStore((s) => s.dirty);
	const openSettings = useUiStore((s) => s.openSettings);
	const { t } = useT();

	let cls = 'sync sync--off';
	let label = t('syncOff');
	let title = t('syncOffTitle');

	if (status === 'unconfigured') {
		cls = 'sync sync--off';
		label = t('syncOff');
		title = t('syncOffTitle');
	} else if (status === 'syncing') {
		cls = 'sync sync--syncing';
		label = t('syncSyncing');
		title = t('syncSyncingTitle');
	} else if (status === 'error') {
		cls = 'sync sync--error';
		label = t('syncError');
		title = t('syncErrorTitle');
	} else if (dirty) {
		cls = 'sync sync--dirty';
		label = t('syncDirty');
		title = t('syncDirtyTitle');
	} else if (status === 'synced') {
		cls = 'sync sync--synced';
		label = `${t('syncSynced')}${lastSyncAt ? ` · ${relativeTime(lastSyncAt)}` : ''}`;
		title = t('syncSynced');
	} else if (status === 'idle') {
		cls = 'sync sync--idle';
		label = t('syncIdle');
		title = t('syncDirtyTitle');
	}

	return (
		<button type='button' className={cls} title={title} onClick={openSettings}>
			{status === 'syncing' ? <Loader2 size={14} className='spin' /> : <i />}
			<span className='sync-label'>{label}</span>
		</button>
	);
}
