import { useState } from 'react';
import { Eye, EyeOff, History, Link2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useUiStore } from '../../store/uiStore';
import { useSyncStore } from '../../store/syncStore';
import { getGist } from '../../services/gist';
import { Modal } from '../common/Modal';
import { GistHistory } from './GistHistory';
import { StatsPanel } from './StatsPanel';

export function SettingsDrawer() {
	const closeSettings = useUiStore((s) => s.closeSettings);
	const config = useSyncStore((s) => s.config);
	const status = useSyncStore((s) => s.status);
	const error = useSyncStore((s) => s.error);
	const connect = useSyncStore((s) => s.connect);
	const createAndConnect = useSyncStore((s) => s.createAndConnect);
	const clearConnection = useSyncStore((s) => s.clearConnection);
	const sync = useSyncStore((s) => s.sync);

	const [token, setToken] = useState('');
	const [gistId, setGistId] = useState(config?.gistId ?? '');
	const [showToken, setShowToken] = useState(false);
	const [busy, setBusy] = useState(false);
	const [msg, setMsg] = useState('');
	const [showHistory, setShowHistory] = useState(false);

	async function bind() {
		const t = token.trim();
		const gid = gistId.trim();
		if (!t) {
			setMsg('请输入 Token');
			return;
		}
		if (!gid) {
			setMsg('请输入 Gist ID');
			return;
		}
		setBusy(true);
		setMsg('');
		try {
			await getGist(t, gid);
			connect(t, gid);
			setMsg('已连接并验证成功');
		} catch (e) {
			setMsg(e instanceof Error ? e.message : '连接失败');
		} finally {
			setBusy(false);
		}
	}

	async function create() {
		const t = token.trim();
		if (!t) {
			setMsg('请输入 Token');
			return;
		}
		setBusy(true);
		setMsg('');
		try {
			await createAndConnect(t);
			setMsg('已创建新 Gist 并完成首次同步');
		} catch (e) {
			setMsg(e instanceof Error ? e.message : '创建失败');
		} finally {
			setBusy(false);
		}
	}

	return (
		<Modal title='设置' onClose={closeSettings} wide>
			<div className='settings'>
				<section className='settings-section'>
					<h3>连接 Gist</h3>
					{config ? (
						<div className='settings-connected'>
							<p>
								已连接 · Gist <code>{config.gistId}</code>
							</p>
							<div className='settings-row'>
								<button type='button' className='btn btn--primary' onClick={() => void sync()} disabled={status === 'syncing'}>
									<RefreshCw size={15} className={status === 'syncing' ? 'spin' : ''} /> 立即同步
								</button>
								<button type='button' className='btn' onClick={() => setShowHistory(true)}>
									<History size={15} /> 历史版本
								</button>
								<button type='button' className='btn' onClick={clearConnection}>
									<Trash2 size={15} /> 清除连接
								</button>
							</div>
							{status === 'error' && (
								<p className='form-warn' role='alert'>
									{error}
								</p>
							)}
						</div>
					) : (
						<div className='settings-form'>
							<label>
								GitHub Token
								<div className='token-input'>
									<input type={showToken ? 'text' : 'password'} value={token} placeholder='ghp_…' onChange={(e) => setToken(e.target.value)} />
									<button type='button' className='icon-btn' aria-label='显示或隐藏 Token' onClick={() => setShowToken((v) => !v)}>
										{showToken ? <EyeOff size={16} /> : <Eye size={16} />}
									</button>
								</div>
							</label>
							<p className='settings-hint'>
								Token 仅存本机浏览器，需要 <code>gist</code> 读写权限，公共电脑请勿保存。
							</p>
							<label>
								绑定已有 Gist ID
								<input type='text' value={gistId} placeholder='粘贴 Gist ID（32 位）' onChange={(e) => setGistId(e.target.value)} />
							</label>
							<div className='settings-row'>
								<button type='button' className='btn btn--primary' onClick={() => void bind()} disabled={busy}>
									<Link2 size={15} /> 绑定并验证
								</button>
								<button type='button' className='btn' onClick={() => void create()} disabled={busy}>
									<Plus size={15} /> 创建新 Gist
								</button>
							</div>
							{msg && <p className='form-warn'>{msg}</p>}
						</div>
					)}
				</section>

				<StatsPanel />

				<section className='settings-section'>
					<h3>关于</h3>
					<p className='settings-hint'>
						数据保存在你自己的 GitHub Gist，本机优先、离线可用。Secret Gist 并非真正私密，请勿存放敏感信息。
					</p>
				</section>
			</div>

			{showHistory && <GistHistory onClose={() => setShowHistory(false)} />}
		</Modal>
	);
}
