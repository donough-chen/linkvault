import { NavLink } from 'react-router-dom';
import { Download, FileText, Images, Link2, Monitor, Moon, Settings, Sun, Upload } from 'lucide-react';
import { useVaultStore } from '../../store/vaultStore';
import { useUiStore } from '../../store/uiStore';
import { GlobalSearch } from '../search/GlobalSearch';
import { SyncIndicator } from './SyncIndicator';

const THEME_META = {
	light: { icon: Sun, next: 'dark', label: '当前浅色，切换深色' },
	dark: { icon: Moon, next: 'auto', label: '当前深色，切换跟随系统' },
	auto: { icon: Monitor, next: 'light', label: '当前跟随系统，切换浅色' },
} as const;

interface TopBarProps {
	onImport: () => void;
	onExport: () => void;
}

export function TopBar({ onImport, onExport }: TopBarProps) {
	const theme = useVaultStore((s) => s.vault.settings.theme);
	const updateSettings = useVaultStore((s) => s.updateSettings);
	const openSettings = useUiStore((s) => s.openSettings);
	const meta = THEME_META[theme];
	const ThemeIcon = meta.icon;

	return (
		<header>
			<div className='bar'>
				<b className='brand'>
					<Link2 size={18} className='brand-mark' /> LinkVault
				</b>
				<GlobalSearch />
				<nav aria-label='资源类型'>
					<NavLink to='/images'>
						<Images size={16} /> 图片
					</NavLink>
					<NavLink to='/files'>
						<FileText size={16} /> 文件
					</NavLink>
				</nav>
				<div className='bar-right'>
					<SyncIndicator />
					<button type='button' className='icon-btn' title={meta.label} aria-label={meta.label} onClick={() => updateSettings({ theme: meta.next })}>
						<ThemeIcon size={18} />
					</button>
					<button type='button' className='icon-btn' title='设置' aria-label='设置' onClick={openSettings}>
						<Settings size={18} />
					</button>
					<button type='button' className='icon-btn' title='导出备份' aria-label='导出备份' onClick={onExport}>
						<Download size={18} />
					</button>
					<button type='button' className='icon-btn' title='导入 JSON' aria-label='导入 JSON' onClick={onImport}>
						<Upload size={18} />
					</button>
				</div>
			</div>
		</header>
	);
}
