import { FileText, Images } from 'lucide-react';
import { useSyncStore } from '../../store/syncStore';
import { useVaultStore } from '../../store/vaultStore';
import { summarizeVault } from '../../services/sync';
import { diffHasChanges, diffVault } from '../../services/diff';
import { useT } from '../../i18n';
import { Modal } from '../common/Modal';

interface Row {
	kind: 'image' | 'file';
	name: string;
	url: string;
}

const MAX_ITEMS = 30;

function renderItems(rows: Row[], moreHidden: string) {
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
			{extra > 0 && <p className='conflict-diff-more'>{moreHidden}</p>}
		</>
	);
}

export function ConflictDialog() {
	const conflict = useSyncStore((s) => s.conflict);
	const resolveConflict = useSyncStore((s) => s.resolveConflict);
	const dismissConflict = useSyncStore((s) => s.dismissConflict);
	const localVault = useVaultStore((s) => s.vault);
	const { t } = useT();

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
		<Modal title={t('syncConflict')} onClose={dismissConflict} wide>
			<div className='confirm-body'>
				<p>{t('conflictHint')}</p>
				<div className='conflict-summary'>
					<div>
						<strong>{t('localSide')}</strong>
						<span>{summarizeVault(localVault)}</span>
					</div>
					<div>
						<strong>{t('remoteSide')}</strong>
						<span>{summarizeVault(conflict.remote)}</span>
					</div>
				</div>

				{!diffHasChanges(diff) ? (
					<p className='conflict-diff-none'>{t('conflictNone')}</p>
				) : (
					<div className='conflict-diff'>
						{localOnly.length > 0 && (
							<section>
								<h4>{t('localOnly', { n: localOnly.length })}</h4>
								{renderItems(localOnly, t('moreHidden', { n: localOnly.length - MAX_ITEMS }))}
							</section>
						)}
						{remoteOnly.length > 0 && (
							<section>
								<h4>{t('remoteOnly', { n: remoteOnly.length })}</h4>
								{renderItems(remoteOnly, t('moreHidden', { n: remoteOnly.length - MAX_ITEMS }))}
							</section>
						)}
						{changed.length > 0 && (
							<section>
								<h4>{t('bothChanged', { n: changed.length })}</h4>
								{renderItems(changed, t('moreHidden', { n: changed.length - MAX_ITEMS }))}
							</section>
						)}
					</div>
				)}
			</div>
			<footer className='confirm-actions'>
				<button type='button' className='btn btn--primary' onClick={() => void resolveConflict('local')}>
					{t('keepLocal')}
				</button>
				<button type='button' className='btn btn--danger' onClick={() => void resolveConflict('remote')}>
					{t('keepRemote')}
				</button>
				<button type='button' className='btn btn--ghost' onClick={dismissConflict}>
					{t('cancel')}
				</button>
			</footer>
		</Modal>
	);
}
