import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useVaultStore } from '../store/vaultStore';
import { useUiStore } from '../store/uiStore';
import { CategoryChips } from '../components/layout/CategoryChips';
import { FileCard } from '../components/file/FileCard';
import { FileForm } from '../components/file/FileForm';
import { EmptyState } from '../components/common/EmptyState';

export function FilesPage() {
	const vault = useVaultStore((s) => s.vault);
	const openPreview = useUiStore((s) => s.openPreview);
	const [category, setCategory] = useState('');
	const [tag, setTag] = useState('');
	const [form, setForm] = useState<null | { mode: 'add' } | { mode: 'edit'; id: string }>(null);
	const [initialUrl, setInitialUrl] = useState<string | undefined>();

	const counts = useMemo(() => {
		const m: Record<string, number> = {};
		for (const f of vault.files) m[f.category] = (m[f.category] ?? 0) + 1;
		return m;
	}, [vault.files]);

	const favoriteCount = useMemo(() => vault.files.filter((f) => f.favorite).length, [vault.files]);

	const allTags = useMemo(() => {
		const s = new Set<string>();
		for (const f of vault.files) for (const t of f.tags ?? []) s.add(t);
		return [...s].sort();
	}, [vault.files]);

	const shown = useMemo(() => {
		let list = vault.files;
		if (category === 'favorites') list = list.filter((f) => f.favorite);
		else if (category) list = list.filter((f) => f.category === category);
		if (tag) list = list.filter((f) => (f.tags ?? []).includes(tag));
		return list;
	}, [vault.files, category, tag]);

	const editingItem = form?.mode === 'edit' ? vault.files.find((f) => f.id === form.id) : undefined;

	function openAdd(url?: string) {
		setInitialUrl(url);
		setForm({ mode: 'add' });
	}

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
			const el = e.target as HTMLElement | null;
			if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
			openAdd();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	// 剪贴板粘贴快速添加：非输入状态下粘贴 URL 直接打开表单
	useEffect(() => {
		const onPaste = (e: ClipboardEvent) => {
			const el = e.target as HTMLElement | null;
			if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
			const text = e.clipboardData?.getData('text')?.trim();
			if (text && /^https?:\/\//i.test(text)) openAdd(text);
		};
		window.addEventListener('paste', onPaste);
		return () => window.removeEventListener('paste', onPaste);
	}, []);

	return (
		<section>
			<div className='toolbar'>
				<CategoryChips
					categories={vault.fileCategories}
					counts={counts}
					total={vault.files.length}
					favoriteCount={favoriteCount}
					active={category}
					onSelect={setCategory}
				/>
				<div className='toolbar-right'>
					{allTags.length > 0 && (
						<select value={tag} onChange={(e) => setTag(e.target.value)} aria-label='标签筛选'>
							<option value=''>全部标签</option>
							{allTags.map((t) => (
								<option key={t} value={t}>
									#{t}
								</option>
							))}
						</select>
					)}
					<button type='button' className='btn btn--primary' onClick={() => openAdd()}>
						<Plus size={16} /> 添加文件
					</button>
				</div>
			</div>

			{!vault.files.length ? (
				<EmptyState
					title='还没有文件'
					hint='添加第一个文件链接，按类型自动分流「打开」或「站内预览」。'
					action={{ label: '添加文件', onClick: () => openAdd() }}
				/>
			) : !shown.length ? (
				<EmptyState
					title='没有匹配的内容'
					hint='试试清除筛选，或添加一个文件。'
					action={{ label: '清除筛选', onClick: () => { setCategory(''); setTag(''); } }}
				/>
			) : (
				<div className='file-list'>
					{shown.map((f) => (
						<FileCard key={f.id} item={f} onEdit={(id) => setForm({ mode: 'edit', id })} onPreview={openPreview} />
					))}
				</div>
			)}

			{form && (
				<FileForm
					mode={form.mode}
					item={editingItem}
					defaultCategory={category && category !== 'favorites' ? category : undefined}
					initialUrl={initialUrl}
					onClose={() => {
						setForm(null);
						setInitialUrl(undefined);
					}}
				/>
			)}
			{vault.files.length > 0 && (
				<button type='button' className='fab' aria-label='添加文件' onClick={() => openAdd()}>
					<Plus size={24} />
				</button>
			)}
		</section>
	);
}
