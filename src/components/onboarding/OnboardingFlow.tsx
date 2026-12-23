import { useState } from 'react';
import { useSyncStore } from '../../store/syncStore';
import { getGist } from '../../services/gist';
import { useT } from '../../i18n';
import { Modal } from '../common/Modal';

export function OnboardingFlow({ onClose }: { onClose: () => void }) {
	const createAndConnect = useSyncStore((s) => s.createAndConnect);
	const connect = useSyncStore((s) => s.connect);
	const { t } = useT();
	const [step, setStep] = useState<'welcome' | 'config'>('welcome');
	const [token, setToken] = useState('');
	const [gistId, setGistId] = useState('');
	const [busy, setBusy] = useState(false);
	const [msg, setMsg] = useState('');

	async function create() {
		if (!token.trim()) {
			setMsg(t('tokenRequired'));
			return;
		}
		setBusy(true);
		setMsg('');
		try {
			await createAndConnect(token.trim());
			onClose();
		} catch (e) {
			setMsg(e instanceof Error ? e.message : t('createFailed'));
			setBusy(false);
		}
	}

	async function bind() {
		if (!token.trim()) {
			setMsg(t('tokenRequired'));
			return;
		}
		if (!gistId.trim()) {
			setMsg(t('gistIdRequired'));
			return;
		}
		setBusy(true);
		setMsg('');
		try {
			await getGist(token.trim(), gistId.trim());
			connect(token.trim(), gistId.trim());
			onClose();
		} catch (e) {
			setMsg(e instanceof Error ? e.message : t('bindFailed'));
			setBusy(false);
		}
	}

	if (step === 'welcome') {
		return (
			<Modal title={t('welcomeTitle')} onClose={onClose}>
				<div className='confirm-body onboarding'>
					<p>{t('welcomeDesc')}</p>
					<p>{t('welcomeToken')}</p>
				</div>
				<footer className='confirm-actions'>
					<button type='button' className='btn btn--primary' onClick={() => setStep('config')}>
						{t('configureSync')}
					</button>
					<button type='button' className='btn btn--ghost' onClick={onClose}>
						{t('skipLocal')}
					</button>
				</footer>
			</Modal>
		);
	}

	return (
		<Modal title={t('configureSync')} onClose={onClose}>
			<div className='form'>
				<label>
					{t('githubToken')}
					<input type='password' value={token} placeholder='ghp_…' onChange={(e) => setToken(e.target.value)} />
				</label>
				<p className='settings-hint'>{t('tokenHint')}</p>
				<label>
					{t('existingGist')}
					<input type='text' value={gistId} placeholder={t('gistIdBindPlaceholder')} onChange={(e) => setGistId(e.target.value)} />
				</label>
				{msg && (
					<p className='form-warn' role='alert'>
						{msg}
					</p>
				)}
				<footer className='confirm-actions'>
					<button type='button' className='btn btn--primary' onClick={() => void (gistId.trim() ? bind() : create())} disabled={busy}>
						{gistId.trim() ? t('bindAndStart') : t('createAndStart')}
					</button>
					<button type='button' className='btn btn--ghost' onClick={onClose}>
						{t('skip')}
					</button>
				</footer>
			</div>
		</Modal>
	);
}
