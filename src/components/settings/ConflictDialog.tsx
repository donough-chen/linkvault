import { useSyncStore } from '../../store/syncStore';
import { useVaultStore } from '../../store/vaultStore';
import { summarizeVault } from '../../services/sync';
import { Modal } from '../common/Modal';

export function ConflictDialog() {
	const conflict = useSyncStore((s) => s.conflict);
	const resolveConflict = useSyncStore((s) => s.resolveConflict);
	const dismissConflict = useSyncStore((s) => s.dismissConflict);
	const localVault = useVaultStore((s) => s.vault);

	if (!conflict) return null;

	return (
		<Modal title='同步冲突' onClose={dismissConflict}>
			<div className='confirm-body'>
				<p>云端与本机数据都发生了变化，请选择保留哪一方：</p>
				<div className='conflict-summary'>
					<div>
						<strong>本机</strong>
						<span>{summarizeVault(localVault)}</span>
					</div>
					<div>
						<strong>云端</strong>
						<span>{summarizeVault(conflict.remote)}</span>
					</div>
				</div>
			</div>
			<footer className='confirm-actions'>
				<button type='button' className='btn btn--primary' onClick={() => void resolveConflict('local')}>
					以本机为准覆盖云端
				</button>
				<button type='button' className='btn btn--danger' onClick={() => void resolveConflict('remote')}>
					以云端为准放弃本地
				</button>
				<button type='button' className='btn btn--ghost' onClick={dismissConflict}>
					取消
				</button>
			</footer>
		</Modal>
	);
}
