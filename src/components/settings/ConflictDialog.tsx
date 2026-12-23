import { FileText, Images } from 'lucide-react';
import { useSyncStore } from '../../store/syncStore';
import { useVaultStore } from '../../store/vaultStore';
import { summarizeVault } from '../../services/sync';
import { diffHasChanges, diffVault } from '../../services/diff';
import { Modal } from '../common/Modal';

interface Row {
	kind: 'image' | 'file';
	name: string;
	url: string;
}

const MAX_ITEMS = 30;

function renderItems(rows: Row[]) {
	const shown = rows.slice(0, MAX_ITEMS);
	const extra = rows.length - shown.length;
	return (
		<>
			<ul className='conflict-diff-list'>
				{shown.map((r, i) => (
					<li key={i} className='conflict-diff-item'>
						{r.kind === 'image' ? <Images size={14} className='conflict-diff-icon' /> : <FileText size={14} className='conflict-diff-icon' />}
						<span className='conflict-diff-name' title={r.url}>
							{r.name}
						</span>
						<span className='conflict-diff-url' title={r.url}>
							{r.url}
						</span>
					</li>
				))}
			</ul>
			{extra > 0 && <p className='conflict-diff-more'>… 另有 {extra} 条未展示</p>}
		</>
	);
}

export function ConflictDialog() {
	const conflict = useSyncStore((s) => s.conflict);
	const resolveConflict = useSyncStore((s) => s.resolveConflict);
	const dismissConflict = useSyncStore((s) => s.dismissConflict);
	const localVault = useVaultStore((s) => s.vault);

	if (!conflict) return null;

	const diff = diffVault(localVault, conflict.remote);
	const localOnly: Row[] = [
		...diff.images.localOnly.map((i) => ({ kind: 'image' as const, name: i.name, url: i.url })),
		...diff.files.localOnly.map((f) => ({ kind: 'file' as const, name: f.name, url: f.url })),
	];
	const remoteOnly: Row[] = [
		...diff.images.remoteOnly.map((i) => ({ kind: 'image' as const, name: i.name, url: i.url })),
		...diff.files.remoteOnly.map((f) => ({ kind: 'file' as const, name: f.name, url: f.url })),
	];
	const changed: Row[] = [
		...diff.images.changed.map((c) => ({ kind: 'image' as const, name: c.name, url: c.url })),
		...diff.files.changed.map((c) => ({ kind: 'file' as const, name: c.name, url: c.url })),
	];

	return (
		<Modal title='同步冲突' onClose={dismissConflict} wide>
			<div className='confirm-body'>
				<p>云端与本机数据都发生了变化，请先查看差异再决定保留哪一方：</p>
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

				{!diffHasChanges(diff) ? (
					<p className='conflict-diff-none'>两侧内容一致，仅元数据时间不同。</p>
				) : (
					<div className='conflict-diff'>
						{localOnly.length > 0 && (
							<section>
								<h4>仅本机有 · {localOnly.length}</h4>
								{renderItems(localOnly)}
							</section>
						)}
						{remoteOnly.length > 0 && (
							<section>
								<h4>仅云端有 · {remoteOnly.length}</h4>
								{renderItems(remoteOnly)}
							</section>
						)}
						{changed.length > 0 && (
							<section>
								<h4>两侧都有但内容不同 · {changed.length}</h4>
								{renderItems(changed)}
							</section>
						)}
					</div>
				)}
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
