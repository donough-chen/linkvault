import { useEffect, useMemo, useState } from 'react';
import { ClipboardPaste, LayoutGrid, List, ListChecks, ListPlus, Plus } from 'lucide-react';
import type { FileItem } from '../models/vault';
import { groupByTime } from '../utils/timeline';
import { useInfiniteList } from '../hooks/useInfiniteList';
import { useVaultStore } from '../store/vaultStore';
import { useToastStore } from '../store/toastStore';
import { useUiStore } from '../store/uiStore';
import { useVisitStatsStore } from '../store/visitStatsStore';
import { useShortcutsStore } from '../store/shortcutsStore';
import { useT } from '../i18n';
import { CategoryChips } from '../components/layout/CategoryChips';
import { FileCard } from '../components/file/FileCard';
import { FileForm } from '../components/file/FileForm';
import { FileBatchForm } from '../components/file/FileBatchForm';
import { EmptyState } from '../components/common/EmptyState';
import { BatchBar } from '../components/common/BatchBar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export function FilesPage() {
	const { t } = useT();
	const vault = useVaultStore((s) => s.vault);
	const show = useToastStore((s) => s.show);
	const openPreview = useUiStore((s) => s.openPreview);
	const addRequest = useUiStore((s) => s.addRequest);
	const consumeAdd = useUiStore((s) => s.consumeAdd);
	const deleteFiles = useVaultStore((s) => s.deleteFiles);
	const moveFiles = useVaultStore((s) => s.moveFiles);
	const addTagFiles = useVaultStore((s) => s.addTagFiles);
	const setFavoriteFiles = useVaultStore((s) => s.setFavoriteFiles);
	const reorderFiles = useVaultStore((s) => s.reorderFiles);
	const visitCounts = useVisitStatsStore((s) => s.counts);

	const [category, setCategory] = useState('');
	const [tag, setTag] = useState('');
	const [sort, setSort] = useState<'newest' | 'updated' | 'name' | 'manual' | 'frequent'>('newest');
	const [view, setView] = useState<'grid' | 'timeline'>('grid');
	const [form, setForm] = useState<null | { mode: 'add' } | { mode: 'edit'; id: string }>(null);
	const [initialUrl, setInitialUrl] = useState<string | undefined>();
	const [batchForm, setBatchForm] = useState(false);
	const [batchUrls, setBatchUrls] = useState<string[] | undefined>();
	const [clipboardSupported, setClipboardSupported] = useState(false);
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
			case 'frequent':
				return [...list].sort((a, b) => (visitCounts[b.id] ?? 0) - (visitCounts[a.id] ?? 0) || b.createdAt.localeCompare(a.createdAt));
			default:
				return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
		}
	}, [vault.files, category, tag, sort, visitCounts]);

	const { count, enabled, sentinelRef } = useInfiniteList(shown.length);
	const visible = shown.slice(0, count);

	const timelineSorted = useMemo(() => [...shown].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [shown]);
	const timelineGroups = useMemo(() => (view === 'timeline' ? groupByTime(timelineSorted, (f) => f.createdAt) : []), [view, timelineSorted]);

	const editingItem = form?.mode === 'edit' ? vault.files.find((f) => f.id === form.id) : undefined;

	const allSelected = shown.length > 0 && shown.every((f) => selected.has(f.id));

	const canDrag = !selecting && sort === 'manual';

	function handleDrop(targetId: string) {
		if (dragId && dragId !== targetId) reorderFiles(dragId, targetId);
		setDragId(null);
		setDragOverId(null);
	}

	function renderCard(f: FileItem) {
		return (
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
		);
	}

	function openAdd(url?: string) {
		setInitialUrl(url);
		setForm({ mode: 'add' });
	}

	function openBatch(urls?: string[]) {
		setBatchUrls(urls);
		setBatchForm(true);
	}

	// 检测剪贴板读取能力（移动端「读取剪贴板」按钮是否展示）
	useEffect(() => {
		setClipboardSupported(typeof navigator !== 'undefined' && !!navigator.clipboard?.readText);
	}, []);

	async function readClipboard() {
		try {
			const text = (await navigator.clipboard.readText())?.trim();
			if (!text) {
				show(t('clipboardEmpty'));
				return;
			}
			const urls = text
				.split(/\r?\n/)
				.map((s) => s.trim())
				.filter((s) => /^https?:\/\//i.test(s));
			if (!urls.length) {
				show(t('clipboardNoLink'));
				return;
			}
			if (urls.length > 1) openBatch(urls);
			else openAdd(urls[0]);
		} catch {
			show(t('clipboardReadFailed'));
		}
	}

	// 命令面板/全局触发的「新建文件」请求
	useEffect(() => {
		if (addRequest === 'file') {
			openAdd();
			consumeAdd();
		}
	}, [addRequest]);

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
		show(t('moved'));
		clearSelection();
	}

	function batchAddTag(tag: string) {
		addTagFiles([...selected], tag);
		show(t('tagAdded'));
		clearSelection();
	}

	function batchFavorite() {
		setFavoriteFiles([...selected], true);
		show(t('favorited'));
		clearSelection();
	}

	function batchDelete() {
		deleteFiles([...selected]);
		setConfirmDelete(false);
		show(t('deletedUndo'), { undo: true });
		clearSelection();
	}

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const key = useShortcutsStore.getState().config.newItem.toLowerCase();
			if (e.key.toLowerCase() !== key || e.metaKey || e.ctrlKey || e.altKey) return;
			const el = e.target as HTMLElement | null;
			if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
			openAdd();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	// 剪贴板粘贴快速添加：非输入状态下粘贴 URL 直接打开表单；多条 URL 则打开批量表单
	useEffect(() => {
		const onPaste = (e: ClipboardEvent) => {
			const el = e.target as HTMLElement | null;
			if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
			const text = e.clipboardData?.getData('text')?.trim();
			if (!text) return;
			const urls = text
				.split(/\r?\n/)
				.map((s) => s.trim())
				.filter((s) => /^https?:\/\//i.test(s));
			if (!urls.length) return;
			e.preventDefault();
			if (urls.length > 1) openBatch(urls);
			else openAdd(urls[0]);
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
					<div className='view-switch' role='group' aria-label={t('viewSwitch')}>
						<button type='button' className={`view-btn${view === 'grid' ? ' on' : ''}`} aria-label={t('viewGrid')} title={t('viewGrid')} onClick={() => setView('grid')}>
							<LayoutGrid size={16} />
						</button>
						<button type='button' className={`view-btn${view === 'timeline' ? ' on' : ''}`} aria-label={t('viewTimeline')} title={t('viewTimeline')} onClick={() => setView('timeline')}>
							<List size={16} />
						</button>
					</div>
					{allTags.length > 0 && (
						<select value={tag} onChange={(e) => setTag(e.target.value)} aria-label={t('tagFilter')}>
							<option value=''>{t('allTags')}</option>
							{allTags.map((tg) => (
								<option key={tg} value={tg}>
									#{tg}
								</option>
							))}
						</select>
					)}
					<select value={sort} onChange={(e) => setSort(e.target.value as 'newest' | 'updated' | 'name' | 'manual' | 'frequent')} aria-label={t('sortLabel')}>
						<option value='newest'>{t('sortNewest')}</option>
						<option value='updated'>{t('sortUpdated')}</option>
						<option value='name'>{t('sortName')}</option>
						<option value='manual'>{t('sortManual')}</option>
						<option value='frequent'>{t('sortFrequent')}</option>
					</select>
					<button type='button' className={`btn${selecting ? ' btn--primary' : ''}`} onClick={() => (selecting ? clearSelection() : setSelecting(true))}>
						<ListChecks size={16} /> {selecting ? t('cancelMultiSelect') : t('multiSelect')}
					</button>
					<button type='button' className='btn btn--batch' title={t('batchAddFile')} aria-label={t('batchAddFile')} onClick={() => openBatch()}>
						<ListPlus size={16} /> <span className='btn-label'>{t('batchAddFile')}</span>
					</button>
					<button type='button' className='btn btn--primary btn--add' onClick={() => openAdd()}>
						<Plus size={16} /> {t('addFile')}
					</button>
				</div>
			</div>

			{!vault.files.length ? (
				<EmptyState
					title={t('noFilesTitle')}
					hint={t('noFilesHint')}
					action={{ label: t('addFile'), onClick: () => openAdd() }}
				/>
			) : !shown.length ? (
				<EmptyState
					title={t('noMatchTitle')}
					hint={t('noMatchHint')}
					action={{ label: t('clearFilter'), onClick: () => { setCategory(''); setTag(''); } }}
				/>
			) : (
				<>
					{view === 'timeline' ? (
						<div className='timeline'>
							{timelineGroups.map((g) => (
								<section key={g.bucket} className='timeline-group'>
									<h3 className='timeline-title'>{g.label}</h3>
									<div className='file-grid'>{g.items.map((f) => renderCard(f))}</div>
								</section>
							))}
						</div>
					) : (
						<>
							<div className='file-grid'>{visible.map((f) => renderCard(f))}</div>
							{enabled && <div ref={sentinelRef} className='list-sentinel' aria-hidden='true' />}
						</>
					)}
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
			{batchForm && (
				<FileBatchForm
					defaultCategory={category && category !== 'favorites' ? category : undefined}
					initialUrls={batchUrls}
					onClose={() => {
						setBatchForm(false);
						setBatchUrls(undefined);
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
			{clipboardSupported && !selecting && (
				<button type='button' className='fab fab--paste' aria-label={t('readClipboard')} title={t('readClipboard')} onClick={readClipboard}>
					<ClipboardPaste size={22} />
				</button>
			)}
			{vault.files.length > 0 && !selecting && (
				<button type='button' className='fab' aria-label={t('addFile')} onClick={() => openAdd()}>
					<Plus size={24} />
				</button>
			)}
			{confirmDelete && (
				<ConfirmDialog
					title={t('batchDelete')}
					message={t('confirmDeleteFiles', { n: selected.size })}
					onClose={() => setConfirmDelete(false)}
					actions={[{ label: t('del'), variant: 'danger', onClick: batchDelete }]}
				/>
			)}
		</section>
	);
}
