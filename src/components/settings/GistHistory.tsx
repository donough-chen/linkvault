import { useEffect, useState } from 'react';
import { History, RotateCw } from 'lucide-react';
import { getGistRevision, listGistCommits, type GistCommit } from '../../services/gist';
import { extractVaultContent } from '../../services/sync';
import { parseVault } from '../../models/vault';
import { useSyncStore } from '../../store/syncStore';
import { useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';

const MAX_SHOWN = 20;

export function GistHistory({ onClose }: { onClose: () => void }) {
	const config = useSyncStore((s) => s.config);
	const importVault = useVaultStore((s) => s.importVault);
	const show = useToastStore((s) => s.show);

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
			setError(e instanceof Error ? e.message : '获取历史版本失败');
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
			if (raw === null) throw new Error('该版本内容缺失或超过大小限制');
			const vault = parseVault(raw);
			importVault(vault);
			show('已恢复到该历史版本，点击「立即同步」推送到云端');
		} catch (e) {
			show(e instanceof Error ? `恢复失败：${e.message}` : '恢复失败');
		} finally {
			setBusy(false);
			setTarget(null);
		}
	}

	const shown = commits.slice(0, MAX_SHOWN);

	return (
		<Modal title='Gist 历史版本' onClose={onClose} wide>
			<div className='history'>
				<p className='history-hint'>选择一个历史版本恢复到本机。恢复后本地会标记为待同步，需点击「立即同步」推送到云端。</p>

				{status === 'loading' ? (
					<div className='skeleton skeleton--block' aria-label='加载中' />
				) : status === 'error' ? (
					<div className='preview-error'>
						<p>{error}</p>
						<button type='button' className='btn' onClick={() => void load()}>
							<RotateCw size={15} /> 重试
						</button>
					</div>
				) : !commits.length ? (
					<p className='history-empty'>暂无历史版本。</p>
				) : (
					<>
						<ul className='history-list'>
							{shown.map((c, i) => (
								<li key={c.version} className='history-item'>
									<span className='history-index'>{i === 0 ? '最新' : `#${i + 1}`}</span>
									<div className='history-info'>
										<strong>{new Date(c.committed_at).toLocaleString()}</strong>
										<code title={c.version}>{c.version.slice(0, 12)}</code>
									</div>
									<button type='button' className='btn btn--sm' onClick={() => setTarget(c)} disabled={busy}>
										<History size={14} /> 恢复
									</button>
								</li>
							))}
						</ul>
						{commits.length > MAX_SHOWN && <p className='history-more'>… 仅显示最近 {MAX_SHOWN} 条，共 {commits.length} 条</p>}
					</>
				)}
			</div>

			{target && (
				<ConfirmDialog
					title='恢复到历史版本'
					message={
						<>
							确定恢复到 <code>{new Date(target.committed_at).toLocaleString()}</code> 的版本？
							<br />
							当前本机数据将被该版本覆盖。
						</>
					}
					onClose={() => setTarget(null)}
					actions={[{ label: '恢复', variant: 'primary', onClick: () => void doRestore(target) }]}
				/>
			)}
		</Modal>
	);
}
