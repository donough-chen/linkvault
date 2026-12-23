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
	const [form, setForm] = useState<null | { mode: 'add' } | { mode: 'edit'; id: string }>(null);

	const counts = useMemo(() => {
		const m: Record<string, number> = {};
		for (const f of vault.files) m[f.category] = (m[f.category] ?? 0) + 1;
		return m;
	}, [vault.files]);

	const favoriteCount = useMemo(() => vault.files.filter((f) => f.favorite).length, [vault.files]);

	const shown = useMemo(() => {
		if (category === 'favorites') return vault.files.filter((f) => f.favorite);
		if (category) return vault.files.filter((f) => f.category === category);
		return vault.files;
	}, [vault.files, category]);

	const editingItem = form?.mode === 'edit' ? vault.files.find((f) => f.id === form.id) : undefined;

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
			const el = e.target as HTMLElement | null;
			if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
			setForm({ mode: 'add' });
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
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
					<button type='button' className='btn btn--primary' onClick={() => setForm({ mode: 'add' })}>
						<Plus size={16} /> 添加文件
					</button>
				</div>
			</div>

			{!vault.files.length ? (
				<EmptyState
					title='还没有文件'
					hint='添加第一个文件链接，按类型自动分流「打开」或「站内预览」。'
					action={{ label: '添加文件', onClick: () => setForm({ mode: 'add' }) }}
				/>
			) : !shown.length ? (
				<EmptyState title='这个分类还是空的' hint='试试查看其他分类。' action={{ label: '查看全部', onClick: () => setCategory('') }} />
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
					onClose={() => setForm(null)}
				/>
			)}
			{vault.files.length > 0 && (
				<button type='button' className='fab' aria-label='添加文件' onClick={() => setForm({ mode: 'add' })}>
					<Plus size={24} />
				</button>
			)}
		</section>
	);
}
