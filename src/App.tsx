import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { parseVault } from './models/vault';
import { DRAFT_KEY, downloadJson } from './services/storage';
import { isOnboarded, markOnboarded } from './services/settings';
import { useVaultStore } from './store/vaultStore';
import { useToastStore } from './store/toastStore';
import { useUiStore } from './store/uiStore';
import { TopBar } from './components/layout/TopBar';
import { Toast } from './components/common/Toast';
import { ImagesPage } from './pages/ImagesPage';
import { FilesPage } from './pages/FilesPage';
import { SettingsDrawer } from './components/settings/SettingsDrawer';
import { ConflictDialog } from './components/settings/ConflictDialog';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';

const PreviewModal = lazy(() => import('./components/file/PreviewModal').then((m) => ({ default: m.PreviewModal })));

export default function App() {
	const vault = useVaultStore((s) => s.vault);
	const loadFailed = useVaultStore((s) => s.loadFailed);
	const importVault = useVaultStore((s) => s.importVault);
	const show = useToastStore((s) => s.show);
	const previewFile = useUiStore((s) => s.previewFile);
	const closePreview = useUiStore((s) => s.closePreview);
	const settingsOpen = useUiStore((s) => s.settingsOpen);
	const closeSettings = useUiStore((s) => s.closeSettings);
	const picker = useRef<HTMLInputElement>(null);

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

	async function importFile(file: File) {
		try {
			const next = parseVault(await file.text());
			if (!window.confirm(`导入 ${next.images.length} 张图片和 ${next.files.length} 个文件？\n这会替换本机整个资源库，建议先导出备份。`)) return;
			importVault(next);
			show('已导入');
		} catch (error) {
			show(error instanceof Error ? `导入失败：${error.message}` : '导入失败，请检查文件');
		}
	}

	function exportData() {
		try {
			downloadJson(JSON.stringify(vault, null, 2), `linkvault-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}.json`);
			show('已导出备份');
		} catch {
			show('导出失败');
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
					本机数据无法解析，已保留原始内容且未覆盖。可先导出原始草稿再导入修复。
					<button type='button' className='btn btn--ghost' onClick={exportRawDraft}>
						导出原始草稿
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

			{previewFile && (
				<Suspense fallback={null}>
					<PreviewModal item={previewFile} onClose={closePreview} />
				</Suspense>
			)}
			{settingsOpen && <SettingsDrawer />}
			<ConflictDialog />
			{onboarding && <OnboardingFlow onClose={finishOnboarding} />}
			<Toast />
		</>
	);
}
