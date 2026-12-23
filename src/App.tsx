import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { parseVault } from './models/vault';
import { DRAFT_KEY, downloadJson } from './services/storage';
import { isOnboarded, markOnboarded } from './services/settings';
import { useVaultStore } from './store/vaultStore';
import { useToastStore } from './store/toastStore';
import { useUiStore } from './store/uiStore';
import { useShortcutsStore } from './store/shortcutsStore';
import { useT } from './i18n';
import { TopBar } from './components/layout/TopBar';
import { Toast } from './components/common/Toast';
import { ImagesPage } from './pages/ImagesPage';
import { FilesPage } from './pages/FilesPage';
import { SettingsDrawer } from './components/settings/SettingsDrawer';
import { ConflictDialog } from './components/settings/ConflictDialog';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { LinkChecker } from './components/common/LinkChecker';
import { DuplicateChecker } from './components/common/DuplicateChecker';
import { BackToTop } from './components/common/BackToTop';

const PreviewModal = lazy(() => import('./components/file/PreviewModal').then((m) => ({ default: m.PreviewModal })));

export default function App() {
	const navigate = useNavigate();
	const vault = useVaultStore((s) => s.vault);
	const loadFailed = useVaultStore((s) => s.loadFailed);
	const importVault = useVaultStore((s) => s.importVault);
	const show = useToastStore((s) => s.show);
	const previewFile = useUiStore((s) => s.previewFile);
	const closePreview = useUiStore((s) => s.closePreview);
	const settingsOpen = useUiStore((s) => s.settingsOpen);
	const closeSettings = useUiStore((s) => s.closeSettings);
	const linkCheckerOpen = useUiStore((s) => s.linkCheckerOpen);
	const closeLinkChecker = useUiStore((s) => s.closeLinkChecker);
	const duplicateCheckerOpen = useUiStore((s) => s.duplicateCheckerOpen);
	const closeDuplicateChecker = useUiStore((s) => s.closeDuplicateChecker);
	const picker = useRef<HTMLInputElement>(null);
	const { t } = useT();

	const [onboarding, setOnboarding] = useState(() => {
		try {
			return typeof localStorage === 'undefined' ? false : !isOnboarded(localStorage);
		} catch {
			return false;
		}
	});

	function finishOnboarding() {
		try {
			if (typeof localStorage !== 'undefined') markOnboarded(localStorage);
		} catch {
			// 忽略写入失败，仍关闭引导
		}
		setOnboarding(false);
	}

	useEffect(() => {
		document.documentElement.dataset.theme = vault.settings.theme;
		const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
		if (meta) {
			meta.content = vault.settings.theme === 'dark' ? '#121417' : '#f7f8fa';
		}
	}, [vault.settings.theme]);

	// 测量顶栏高度，供吸顶工具栏定位（响应断点/语言/Vault 变化）
	useLayoutEffect(() => {
		const header = document.querySelector('header');
		if (!header) return;
		const update = () =>
			document.documentElement.style.setProperty('--topbar-h', `${header.offsetHeight}px`);
		update();
		const ro = new ResizeObserver(update);
		ro.observe(header);
		window.addEventListener('resize', update);
		return () => {
			ro.disconnect();
			window.removeEventListener('resize', update);
		};
	}, []);

	// 快捷键（可自定义）：在图片/文件页之间切换（输入状态下不响应）
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const key = useShortcutsStore.getState().config.switchTab.toLowerCase();
			if (e.key.toLowerCase() !== key || e.metaKey || e.ctrlKey || e.altKey) return;
			const el = e.target as HTMLElement | null;
			if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
			const to = window.location.hash.includes('/files') ? '/images' : '/files';
			navigate(to);
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [navigate]);

	async function importFile(file: File) {
		try {
			const next = parseVault(await file.text());
			if (!window.confirm(t('importPrompt', { images: next.images.length, files: next.files.length }))) return;
			importVault(next);
			show(t('imported'));
		} catch (error) {
			show(error instanceof Error ? `${t('importFailed')}：${error.message}` : t('importFailedDetail'));
		}
	}

	function exportData() {
		try {
			downloadJson(JSON.stringify(vault, null, 2), `linkvault-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}.json`);
			show(t('exported'));
		} catch {
			show(t('exportFailed'));
		}
	}

	function exportRawDraft() {
		const raw = localStorage.getItem(DRAFT_KEY);
		if (raw !== null) downloadJson(raw, 'linkvault-draft-recovery.json');
	}

	return (
		<>
			<TopBar onImport={() => picker.current?.click()} onExport={exportData} />
			<input
				ref={picker}
				type='file'
				accept='.json,application/json'
				hidden
				onChange={(e) => {
					const f = e.currentTarget.files?.[0];
					e.currentTarget.value = '';
					if (f) void importFile(f);
				}}
			/>
			{loadFailed && (
				<div className='banner banner--warn' role='alert'>
					{t('loadFailedBanner')}
					<button type='button' className='btn btn--ghost' onClick={exportRawDraft}>
						{t('exportRawDraft')}
					</button>
				</div>
			)}
			<main>
				<Routes>
					<Route path='/images' element={<ImagesPage />} />
					<Route path='/files' element={<FilesPage />} />
					<Route path='*' element={<Navigate to='/images' replace />} />
				</Routes>
			</main>

			<BackToTop />

			{previewFile && (
				<Suspense fallback={null}>
					<PreviewModal item={previewFile} onClose={closePreview} />
				</Suspense>
			)}
			{settingsOpen && <SettingsDrawer />}
			{linkCheckerOpen && <LinkChecker onClose={closeLinkChecker} />}
			{duplicateCheckerOpen && <DuplicateChecker onClose={closeDuplicateChecker} />}
			<ConflictDialog />
			{onboarding && <OnboardingFlow onClose={finishOnboarding} />}
			<Toast />
		</>
	);
}
