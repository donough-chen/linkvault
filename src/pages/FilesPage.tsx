import { useEffect, useMemo, useState } from 'react';
import { ListChecks, Plus } from 'lucide-react';
import { useInfiniteList } from '../hooks/useInfiniteList';
import { useVaultStore } from '../store/vaultStore';
import { useToastStore } from '../store/toastStore';
import { useUiStore } from '../store/uiStore';
import { CategoryChips } from '../components/layout/CategoryChips';
import { FileCard } from '../components/file/FileCard';
import { FileForm } from '../components/file/FileForm';
import { EmptyState } from '../components/common/EmptyState';
import { BatchBar } from '../components/common/BatchBar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export function FilesPage() {
	const vault = useVaultStore((s) => s.vault);
	const show = useToastStore((s) => s.show);
	const openPreview = useUiStore((s) => s.openPreview);
	const deleteFiles = useVaultStore((s) => s.deleteFiles);
	const moveFiles = useVaultStore((s) => s.moveFiles);
	const addTagFiles = useVaultStore((s) => s.addTagFiles);
	const setFavoriteFiles = useVaultStore((s) => s.setFavoriteFiles);
	const reorderFiles = useVaultStore((s) => s.reorderFiles);

	const [category, setCategory] = useState('');
	const [tag, setTag] = useState('');
	const [sort, setSort] = useState<'newest' | 'updated' | 'name' | 'manual'>('newest');
	const [form, setForm] = useState<null | { mode: 'add' } | { mode: 'edit'; id: string }>(null);
	const [initialUrl, setInitialUrl] = useState<string | undefined>();
	const [selecting, setSelecting] = useState(false);
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [dragId, setDragId] = useState<string | null>(null);
	const [dragOverId, setDragOverId] = useState<string | null>(null);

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
		switch (sort) {
			case 'name':
				return [...list].sort((a, b) => a.name.localeCompare(b.name));
			case 'updated':
				return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
			case 'manual':
				return [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
			default:
				return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
		}
	}, [vault.files, category, tag, sort]);

	const { count, enabled, sentinelRef } = useInfiniteList(shown.length);
	const visible = shown.slice(0, count);

	const editingItem = form?.mode === 'edit' ? vault.files.find((f) => f.id === form.id) : undefined;

	const allSelected = shown.length > 0 && shown.every((f) => selected.has(f.id));

	const canDrag = !selecting && sort === 'manual';

	function handleDrop(targetId: string) {
		if (dragId && dragId !== targetId) reorderFiles(dragId, targetId);
		setDragId(null);
		setDragOverId(null);
	}

	function openAdd(url?: string) {
		setInitialUrl(url);
		setForm({ mode: 'add' });
	}

	function clearSelection() {
		setSelected(new Set());
		setSelecting(false);
	}

	function toggleSelect(id: string) {
		setSelected((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}

	function toggleAll() {
		if (allSelected) setSelected(new Set());
		else setSelected(new Set(shown.map((f) => f.id)));
	}

	function batchMove(cat: string) {
		moveFiles([...selected], cat);
		show('已移动');
		clearSelection();
	}

	function batchAddTag(t: string) {
		addTagFiles([...selected], t);
		show('已添加标签');
		clearSelection();
	}

	function batchFavorite() {
		setFavoriteFiles([...selected], true);
		show('已收藏');
		clearSelection();
	}

	function batchDelete() {
		deleteFiles([...selected]);
		setConfirmDelete(false);
		show('已删除，点击撤销', { undo: true });
		clearSelection();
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
					<select value={sort} onChange={(e) => setSort(e.target.value as 'newest' | 'updated' | 'name' | 'manual')} aria-label='排序方式'>
						<option value='newest'>最新添加</option>
						<option value='updated'>最近修改</option>
						<option value='name'>名称 A→Z</option>
						<option value='manual'>手动排序</option>
					</select>
					<button type='button' className={`btn${selecting ? ' btn--primary' : ''}`} onClick={() => (selecting ? clearSelection() : setSelecting(true))}>
						<ListChecks size={16} /> {selecting ? '取消多选' : '多选'}
					</button>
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
				<>
					<div className='file-list'>
						{visible.map((f) => (
							<FileCard
								key={f.id}
								item={f}
								onEdit={(id) => setForm({ mode: 'edit', id })}
								onPreview={openPreview}
								selecting={selecting}
								selected={selected.has(f.id)}
								onToggleSelect={() => toggleSelect(f.id)}
								draggable={canDrag}
								dragging={dragId === f.id}
								dragOver={dragOverId === f.id}
								onDragStart={() => setDragId(f.id)}
								onDragOver={(e) => {
									if (canDrag) {
										e.preventDefault();
										setDragOverId(f.id);
									}
								}}
								onDrop={() => handleDrop(f.id)}
								onDragEnd={() => {
									setDragId(null);
									setDragOverId(null);
								}}
							/>
						))}
					</div>
					{enabled && <div ref={sentinelRef} className='list-sentinel' aria-hidden='true' />}
				</>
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
			{selecting && (
				<BatchBar
					count={selected.size}
					total={shown.length}
					allSelected={allSelected}
					categories={vault.fileCategories.map((c) => ({ id: c.id, name: c.name }))}
					onToggleAll={toggleAll}
					onClear={clearSelection}
					onMove={batchMove}
					onAddTag={batchAddTag}
					onFavorite={batchFavorite}
					onDelete={() => setConfirmDelete(true)}
				/>
			)}
			{vault.files.length > 0 && !selecting && (
				<button type='button' className='fab' aria-label='添加文件' onClick={() => openAdd()}>
					<Plus size={24} />
				</button>
			)}
			{confirmDelete && (
				<ConfirmDialog
					title='批量删除'
					message={<>确定删除选中的 {selected.size} 个文件？删除后 3 秒内可撤销。</>}
					onClose={() => setConfirmDelete(false)}
					actions={[{ label: '删除', variant: 'danger', onClick: batchDelete }]}
				/>
			)}
		</section>
	);
}
