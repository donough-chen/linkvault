import { useState } from 'react';
import { Eye, EyeOff, History, Link2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useT } from '../../i18n';
import { useUiStore } from '../../store/uiStore';
import { useSyncStore } from '../../store/syncStore';
import { useShortcutsStore } from '../../store/shortcutsStore';
import { useVaultStore } from '../../store/vaultStore';
import type { ShortcutConfig } from '../../services/shortcuts';
import { getGist } from '../../services/gist';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { GistHistory } from './GistHistory';
import { StatsPanel } from './StatsPanel';

export function SettingsDrawer() {
	const { t, lang } = useT();
	const closeSettings = useUiStore((s) => s.closeSettings);
	const config = useSyncStore((s) => s.config);
	const status = useSyncStore((s) => s.status);
	const error = useSyncStore((s) => s.error);
	const connect = useSyncStore((s) => s.connect);
	const createAndConnect = useSyncStore((s) => s.createAndConnect);
	const clearConnection = useSyncStore((s) => s.clearConnection);
	const sync = useSyncStore((s) => s.sync);
	const vaults = useSyncStore((s) => s.vaults);
	const activeVaultId = useSyncStore((s) => s.activeVaultId);
	const switchVault = useSyncStore((s) => s.switchVault);
	const addVault = useSyncStore((s) => s.addVault);
	const removeVault = useSyncStore((s) => s.removeVault);
	const renameVault = useSyncStore((s) => s.renameVault);
	const updateSettings = useVaultStore((s) => s.updateSettings);
	const shortcuts = useShortcutsStore((s) => s.config);
	const updateShortcut = useShortcutsStore((s) => s.update);
	const resetShortcuts = useShortcutsStore((s) => s.reset);

	function setKey(field: keyof ShortcutConfig, raw: string) {
		const v = raw.trim().toLowerCase().slice(-1);
		if (!v) return;
		updateShortcut({ [field]: v });
	}

	const [token, setToken] = useState('');
	const [gistId, setGistId] = useState(config?.gistId ?? '');
	const [showToken, setShowToken] = useState(false);
	const [busy, setBusy] = useState(false);
	const [msg, setMsg] = useState('');
	const [showHistory, setShowHistory] = useState(false);
	const [pendingRemove, setPendingRemove] = useState<string | null>(null);

	async function bind() {
		const tk = token.trim();
		const gid = gistId.trim();
		if (!tk) {
			setMsg(t('tokenRequired'));
			return;
		}
		if (!gid) {
			setMsg(t('gistIdRequired'));
			return;
		}
		setBusy(true);
		setMsg('');
		try {
			await getGist(tk, gid);
			connect(tk, gid);
			setMsg(t('connectedVerified'));
		} catch (e) {
			setMsg(e instanceof Error ? e.message : t('connectFailed'));
		} finally {
			setBusy(false);
		}
	}

	async function create() {
		const tk = token.trim();
		if (!tk) {
			setMsg(t('tokenRequired'));
			return;
		}
		setBusy(true);
		setMsg('');
		try {
			await createAndConnect(tk);
			setMsg(t('createdSynced'));
		} catch (e) {
			setMsg(e instanceof Error ? e.message : t('createFailed'));
		} finally {
			setBusy(false);
		}
	}

	return (
		<Modal title={t('settingsTitle2')} onClose={closeSettings} wide>
			<div className='settings'>
				<section className='settings-section'>
					<h3>{t('connectGist')}</h3>
					{config ? (
						<div className='settings-connected'>
							<p>
								{t('connected')} · Gist <code>{config.gistId}</code>
							</p>
							<div className='settings-row'>
								<button type='button' className='btn btn--primary' onClick={() => void sync()} disabled={status === 'syncing'}>
									<RefreshCw size={15} className={status === 'syncing' ? 'spin' : ''} /> {t('syncNow')}
								</button>
								<button type='button' className='btn' onClick={() => setShowHistory(true)}>
									<History size={15} /> {t('historyVersions')}
								</button>
								<button type='button' className='btn' onClick={clearConnection}>
									<Trash2 size={15} /> {t('clearConnection')}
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
								{t('githubToken')}
								<div className='token-input'>
									<input type={showToken ? 'text' : 'password'} value={token} placeholder='ghp_…' onChange={(e) => setToken(e.target.value)} />
									<button type='button' className='icon-btn' aria-label={t('showHideToken')} onClick={() => setShowToken((v) => !v)}>
										{showToken ? <EyeOff size={16} /> : <Eye size={16} />}
									</button>
								</div>
							</label>
							<p className='settings-hint'>{t('tokenHint')}</p>
							<label>
								{t('bindGist')}
								<input type='text' value={gistId} placeholder={t('gistIdPlaceholder')} onChange={(e) => setGistId(e.target.value)} />
							</label>
							<div className='settings-row'>
								<button type='button' className='btn btn--primary' onClick={() => void bind()} disabled={busy}>
									<Link2 size={15} /> {t('bindVerify')}
								</button>
								<button type='button' className='btn' onClick={() => void create()} disabled={busy}>
									<Plus size={15} /> {t('createGist')}
								</button>
							</div>
							{msg && <p className='form-warn'>{msg}</p>}
						</div>
					)}
				</section>

				<section className='settings-section'>
					<h3>{t('vaultsTitle')}</h3>
					<ul className='vault-list'>
						{vaults.map((v) => (
							<li key={v.id} className={`vault-row${v.id === activeVaultId ? ' vault-row--active' : ''}`}>
								<input
									type='text'
									className='vault-name'
									defaultValue={v.name}
									aria-label={t('categoryName')}
									onBlur={(e) => renameVault(v.id, e.target.value)}
									onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
								/>
								<span className='vault-gist'>{v.config ? v.config.gistId.slice(0, 8) : '—'}</span>
								{v.id === activeVaultId ? (
									<span className='vault-active'>{t('currentVault')}</span>
								) : (
									<button type='button' className='btn btn--sm' onClick={() => switchVault(v.id)}>
										{t('switchVault')}
									</button>
								)}
								{vaults.length > 1 && (
									<button type='button' className='icon-btn danger' aria-label={t('removeVault')} onClick={() => setPendingRemove(v.id)}>
										<Trash2 size={15} />
									</button>
								)}
							</li>
						))}
					</ul>
					<button type='button' className='btn' onClick={() => addVault()}>
						<Plus size={15} /> {t('addVault')}
					</button>
				</section>

				<section className='settings-section'>
					<h3>{t('language')}</h3>
					<div className='settings-row'>
						<button type='button' className={`btn${lang === 'zh' ? ' btn--primary' : ''}`} onClick={() => updateSettings({ lang: 'zh' })}>
							中文
						</button>
						<button type='button' className={`btn${lang === 'en' ? ' btn--primary' : ''}`} onClick={() => updateSettings({ lang: 'en' })}>
							English
						</button>
					</div>
				</section>

				<StatsPanel />

				<section className='settings-section'>
					<h3>{t('shortcuts')}</h3>
					<div className='shortcuts'>
						<label className='shortcut-row'>
							<span>{t('shortcutNewItem')}</span>
							<input value={shortcuts.newItem} maxLength={1} aria-label={t('shortcutNewItem')} onChange={(e) => setKey('newItem', e.target.value)} />
						</label>
						<label className='shortcut-row'>
							<span>{t('shortcutSearch')}</span>
							<input value={shortcuts.search} maxLength={1} aria-label={t('shortcutSearch')} onChange={(e) => setKey('search', e.target.value)} />
						</label>
						<label className='shortcut-row'>
							<span>{t('shortcutSwitchTab')}</span>
							<input value={shortcuts.switchTab} maxLength={1} aria-label={t('shortcutSwitchTab')} onChange={(e) => setKey('switchTab', e.target.value)} />
						</label>
						<button type='button' className='btn btn--ghost' onClick={resetShortcuts}>
							{t('resetDefault')}
						</button>
					</div>
				</section>

				<section className='settings-section'>
					<h3>{t('about')}</h3>
					<p className='settings-hint'>{t('aboutHint')}</p>
				</section>
			</div>

			{showHistory && <GistHistory onClose={() => setShowHistory(false)} />}
			{pendingRemove && (
				<ConfirmDialog
					title={t('removeVault')}
					message={t('vaultRemoveConfirm', { name: vaults.find((v) => v.id === pendingRemove)?.name ?? '' })}
					onClose={() => setPendingRemove(null)}
					actions={[
						{
							label: t('del'),
							variant: 'danger',
							onClick: () => {
								removeVault(pendingRemove);
								setPendingRemove(null);
							},
						},
					]}
				/>
			)}
		</Modal>
	);
}
