import { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { CopyCheck, Download, FileText, Images, Link2, Monitor, Moon, SearchCheck, Settings, Sun, Upload } from 'lucide-react';
import { useT } from '../../i18n';
import { useVaultStore } from '../../store/vaultStore';
import { useUiStore } from '../../store/uiStore';
import { useSyncStore } from '../../store/syncStore';
import { GlobalSearch } from '../search/GlobalSearch';
import { SyncIndicator } from './SyncIndicator';

interface TopBarProps {
	onImport: () => void;
	onExport: () => void;
}

export function TopBar({ onImport, onExport }: TopBarProps) {
	const { t } = useT();
	const theme = useVaultStore((s) => s.vault.settings.theme);
	const updateSettings = useVaultStore((s) => s.updateSettings);
	const openSettings = useUiStore((s) => s.openSettings);
	const openLinkChecker = useUiStore((s) => s.openLinkChecker);
	const openDuplicateChecker = useUiStore((s) => s.openDuplicateChecker);
	const vaults = useSyncStore((s) => s.vaults);
	const activeVaultId = useSyncStore((s) => s.activeVaultId);
	const switchVault = useSyncStore((s) => s.switchVault);

	const meta = useMemo(
		() => ({
			light: { icon: Sun, next: 'dark' as const, label: '当前浅色，切换深色' },
			dark: { icon: Moon, next: 'auto' as const, label: '当前深色，切换跟随系统' },
			auto: { icon: Monitor, next: 'light' as const, label: '当前跟随系统，切换浅色' },
		}),
		[],
	)[theme];
	const ThemeIcon = meta.icon;

	return (
		<header>
			<div className='bar'>
				<b className='brand'>
					<Link2 size={18} className='brand-mark' /> {t('brand')}
				</b>
				<GlobalSearch />
				<nav aria-label='资源类型' title='按 G 在图片/文件间切换'>
					<NavLink to='/images'>
						<Images size={16} /> {t('navImages')}
					</NavLink>
					<NavLink to='/files'>
						<FileText size={16} /> {t('navFiles')}
					</NavLink>
				</nav>
				<div className='bar-right'>
					{vaults.length > 1 && (
						<select
							className='vault-switch'
							value={activeVaultId}
							aria-label={t('vaultsTitle')}
							title={t('vaultsTitle')}
							onChange={(e) => switchVault(e.target.value)}
						>
							{vaults.map((v) => (
								<option key={v.id} value={v.id}>
									{v.name}
								</option>
							))}
						</select>
					)}
					<SyncIndicator />
					<button type='button' className='icon-btn' title={t('themeTitle')} aria-label={t('themeTitle')} onClick={() => updateSettings({ theme: meta.next })}>
						<ThemeIcon size={18} />
					</button>
					<button type='button' className='icon-btn' title={t('settingsTitle')} aria-label={t('settingsTitle')} onClick={openSettings}>
						<Settings size={18} />
					</button>
					<button type='button' className='icon-btn' title={t('linkCheckerTitle')} aria-label={t('linkCheckerTitle')} onClick={openLinkChecker}>
						<SearchCheck size={18} />
					</button>
					<button type='button' className='icon-btn' title={t('duplicateCheckerTitle')} aria-label={t('duplicateCheckerTitle')} onClick={openDuplicateChecker}>
						<CopyCheck size={18} />
					</button>
					<button type='button' className='icon-btn' title={t('exportTitle')} aria-label={t('exportTitle')} onClick={onExport}>
						<Download size={18} />
					</button>
					<button type='button' className='icon-btn' title={t('importTitle')} aria-label={t('importTitle')} onClick={onImport}>
						<Upload size={18} />
					</button>
				</div>
			</div>
		</header>
	);
}
