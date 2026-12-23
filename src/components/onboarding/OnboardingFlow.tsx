import { useState } from 'react';
import { useSyncStore } from '../../store/syncStore';
import { getGist } from '../../services/gist';
import { Modal } from '../common/Modal';

export function OnboardingFlow({ onClose }: { onClose: () => void }) {
	const createAndConnect = useSyncStore((s) => s.createAndConnect);
	const connect = useSyncStore((s) => s.connect);
	const [step, setStep] = useState<'welcome' | 'config'>('welcome');
	const [token, setToken] = useState('');
	const [gistId, setGistId] = useState('');
	const [busy, setBusy] = useState(false);
	const [msg, setMsg] = useState('');

	async function create() {
		if (!token.trim()) {
			setMsg('请输入 Token');
			return;
		}
		setBusy(true);
		setMsg('');
		try {
			await createAndConnect(token.trim());
			onClose();
		} catch (e) {
			setMsg(e instanceof Error ? e.message : '创建失败');
			setBusy(false);
		}
	}

	async function bind() {
		if (!token.trim()) {
			setMsg('请输入 Token');
			return;
		}
		if (!gistId.trim()) {
			setMsg('请输入 Gist ID');
			return;
		}
		setBusy(true);
		setMsg('');
		try {
			await getGist(token.trim(), gistId.trim());
			connect(token.trim(), gistId.trim());
			onClose();
		} catch (e) {
			setMsg(e instanceof Error ? e.message : '绑定失败');
			setBusy(false);
		}
	}

	if (step === 'welcome') {
		return (
			<Modal title='欢迎使用 LinkVault' onClose={onClose}>
				<div className='confirm-body onboarding'>
					<p>LinkVault 是一个纯静态的链接收藏站，所有数据保存在你自己的 GitHub Gist，本机优先、离线可用。</p>
					<p>
						需要申请一个 GitHub Personal Access Token（仅需 <code>gist</code> 读写权限）。
					</p>
				</div>
				<footer className='confirm-actions'>
					<button type='button' className='btn btn--primary' onClick={() => setStep('config')}>
						配置同步
					</button>
					<button type='button' className='btn btn--ghost' onClick={onClose}>
						跳过，先本地使用
					</button>
				</footer>
			</Modal>
		);
	}

	return (
		<Modal title='配置同步' onClose={onClose}>
			<div className='form'>
				<label>
					GitHub Token
					<input type='password' value={token} placeholder='ghp_…' onChange={(e) => setToken(e.target.value)} />
				</label>
				<p className='settings-hint'>
					Token 仅存本机浏览器，需要 <code>gist</code> 读写权限，公共电脑请勿保存。
				</p>
				<label>
					已有 Gist ID（可选）
					<input type='text' value={gistId} placeholder='粘贴 Gist ID 以绑定，留空则新建' onChange={(e) => setGistId(e.target.value)} />
				</label>
				{msg && (
					<p className='form-warn' role='alert'>
						{msg}
					</p>
				)}
				<footer className='confirm-actions'>
					<button type='button' className='btn btn--primary' onClick={() => void (gistId.trim() ? bind() : create())} disabled={busy}>
						{gistId.trim() ? '绑定并开始' : '创建新 Gist 并开始'}
					</button>
					<button type='button' className='btn btn--ghost' onClick={onClose}>
						跳过
					</button>
				</footer>
			</div>
		</Modal>
	);
}
