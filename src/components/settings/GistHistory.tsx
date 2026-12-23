import { useEffect, useState } from 'react';
import { History, RotateCw } from 'lucide-react';
import { getGistRevision, listGistCommits, type GistCommit } from '../../services/gist';
import { extractVaultContent } from '../../services/sync';
import { parseVault } from '../../models/vault';
import { useSyncStore } from '../../store/syncStore';
import { useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
import { useT } from '../../i18n';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';

const MAX_SHOWN = 20;

export function GistHistory({ onClose }: { onClose: () => void }) {
	const config = useSyncStore((s) => s.config);
	const importVault = useVaultStore((s) => s.importVault);
	const show = useToastStore((s) => s.show);
	const { t } = useT();

	const [commits, setCommits] = useState<GistCommit[]>([]);
	const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
	const [error, setError] = useState('');
	const [target, setTarget] = useState<GistCommit | null>(null);
	const [busy, setBusy] = useState(false);

	async function load() {
		if (!config) return;
		setStatus('loading');
		setError('');
		try {
			const list = await listGistCommits(config.token, config.gistId);
			setCommits(list);
			setStatus('ready');
		} catch (e) {
			setError(e instanceof Error ? e.message : t('getHistoryFailed'));
			setStatus('error');
		}
	}

	useEffect(() => {
		void load();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	async function doRestore(commit: GistCommit) {
		if (!config) return;
		setBusy(true);
		try {
			const gist = await getGistRevision(config.token, config.gistId, commit.version);
			const raw = extractVaultContent(gist);
			if (raw === null) throw new Error(t('versionMissing'));
			const vault = parseVault(raw);
			importVault(vault);
			show(t('restored'));
		} catch (e) {
			show(e instanceof Error ? `${t('restoreFailed')}：${e.message}` : t('restoreFailed'));
		} finally {
			setBusy(false);
			setTarget(null);
		}
	}

	const shown = commits.slice(0, MAX_SHOWN);

	return (
		<Modal title={t('gistHistory')} onClose={onClose} wide>
			<div className='history'>
				<p className='history-hint'>{t('historyHint')}</p>

				{status === 'loading' ? (
					<div className='skeleton skeleton--block' aria-label={t('loading')} />
				) : status === 'error' ? (
					<div className='preview-error'>
						<p>{error}</p>
						<button type='button' className='btn' onClick={() => void load()}>
							<RotateCw size={15} /> {t('retry')}
						</button>
					</div>
				) : !commits.length ? (
					<p className='history-empty'>{t('noHistory')}</p>
				) : (
					<>
						<ul className='history-list'>
							{shown.map((c, i) => (
								<li key={c.version} className='history-item'>
									<span className='history-index'>{i === 0 ? t('latest') : `#${i + 1}`}</span>
									<div className='history-info'>
										<strong>{new Date(c.committed_at).toLocaleString()}</strong>
										<code title={c.version}>{c.version.slice(0, 12)}</code>
									</div>
									<button type='button' className='btn btn--sm' onClick={() => setTarget(c)} disabled={busy}>
										<History size={14} /> {t('restore')}
									</button>
								</li>
							))}
						</ul>
						{commits.length > MAX_SHOWN && <p className='history-more'>{t('historyMore', { shown: MAX_SHOWN, total: commits.length })}</p>}
					</>
				)}
			</div>

			{target && (
				<ConfirmDialog
					title={t('restoreTitle')}
					message={
						<>
							{t('restoreConfirm', { time: new Date(target.committed_at).toLocaleString() })}
							<br />
							{t('restoreOverwrite')}
						</>
					}
					onClose={() => setTarget(null)}
					actions={[{ label: t('restore'), variant: 'primary', onClick: () => void doRestore(target) }]}
				/>
			)}
		</Modal>
	);
}
