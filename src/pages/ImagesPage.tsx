import { useEffect, useMemo, useState } from 'react';
import { ClipboardPaste, LayoutGrid, List, ListChecks, ListPlus, Plus } from 'lucide-react';
import type { ImageItem } from '../models/vault';
import { groupByTime } from '../utils/timeline';
import { useInfiniteList } from '../hooks/useInfiniteList';
import { useVaultStore } from '../store/vaultStore';
import { useToastStore } from '../store/toastStore';
import { useVisitStatsStore } from '../store/visitStatsStore';
import { useShortcutsStore } from '../store/shortcutsStore';
import { useUiStore } from '../store/uiStore';
import { useT } from '../i18n';
import { CategoryChips } from '../components/layout/CategoryChips';
import { ImageCard } from '../components/image/ImageCard';
import { ImageForm } from '../components/image/ImageForm';
import { ImageBatchForm } from '../components/image/ImageBatchForm';
import { CategoryManager } from '../components/image/CategoryManager';
import { Lightbox } from '../components/image/Lightbox';
import { EmptyState } from '../components/common/EmptyState';
import { BatchBar } from '../components/common/BatchBar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

type SortMode = 'newest' | 'updated' | 'name' | 'manual' | 'frequent';

export function ImagesPage() {
	const { t } = useT();
	const vault = useVaultStore((s) => s.vault);
	const show = useToastStore((s) => s.show);
	const deleteImages = useVaultStore((s) => s.deleteImages);
	const moveImages = useVaultStore((s) => s.moveImages);
	const addTagImages = useVaultStore((s) => s.addTagImages);
	const setFavoriteImages = useVaultStore((s) => s.setFavoriteImages);
	const reorderImages = useVaultStore((s) => s.reorderImages);
	const visitCounts = useVisitStatsStore((s) => s.counts);
	const recordVisit = useVisitStatsStore((s) => s.record);
	const addRequest = useUiStore((s) => s.addRequest);
	const consumeAdd = useUiStore((s) => s.consumeAdd);

	const [category, setCategory] = useState('');
	const [tag, setTag] = useState('');
	const [sort, setSort] = useState<SortMode>('newest');
	const [view, setView] = useState<'grid' | 'timeline'>('grid');
	const [form, setForm] = useState<null | { mode: 'add' } | { mode: 'edit'; id: string }>(null);
	const [initialUrl, setInitialUrl] = useState<string | undefined>();
	const [batchForm, setBatchForm] = useState(false);
	const [batchUrls, setBatchUrls] = useState<string[] | undefined>();
	const [clipboardSupported, setClipboardSupported] = useState(false);
	const [managing, setManaging] = useState(false);
	const [lightbox, setLightbox] = useState<number | null>(null);
	const [selecting, setSelecting] = useState(false);
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [dragId, setDragId] = useState<string | null>(null);
	const [dragOverId, setDragOverId] = useState<string | null>(null);

	const counts = useMemo(() => {
		const m: Record<string, number> = {};
		for (const i of vault.images) m[i.category] = (m[i.category] ?? 0) + 1;
		return m;
	}, [vault.images]);

	const favoriteCount = useMemo(() => vault.images.filter((i) => i.favorite).length, [vault.images]);
	const catById = useMemo(() => new Map(vault.imageCategories.map((c) => [c.id, c])), [vault.imageCategories]);

	const allTags = useMemo(() => {
		const s = new Set<string>();
		for (const i of vault.images) for (const t of i.tags ?? []) s.add(t);
		return [...s].sort();
	}, [vault.images]);

	const shown = useMemo(() => {
		let list = vault.images;
		if (category === 'favorites') list = list.filter((i) => i.favorite);
		else if (category) list = list.filter((i) => i.category === category);
		if (tag) list = list.filter((i) => (i.tags ?? []).includes(tag));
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
	}, [vault.images, category, tag, sort, visitCounts]);

	const { count, enabled, sentinelRef } = useInfiniteList(shown.length);
	const visible = shown.slice(0, count);

	// 时间轴视图：按添加时间倒序分组；灯箱在两种视图下使用一致的索引列表。
	const timelineSorted = useMemo(() => [...shown].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [shown]);
	const timelineGroups = useMemo(() => (view === 'timeline' ? groupByTime(timelineSorted, (i) => i.createdAt) : []), [view, timelineSorted]);
	const lightboxItems = view === 'timeline' ? timelineSorted : visible;

	const editingItem = form?.mode === 'edit' ? vault.images.find((i) => i.id === form.id) : undefined;

	const allSelected = shown.length > 0 && shown.every((i) => selected.has(i.id));

	const canDrag = !selecting && sort === 'manual';

	function handleDrop(targetId: string) {
		if (dragId && dragId !== targetId) reorderImages(dragId, targetId);
		setDragId(null);
		setDragOverId(null);
	}

	function renderCard(i: ImageItem, lightboxIndex: number) {
		return (
			<ImageCard
				key={i.id}
				item={i}
				category={catById.get(i.category)}
				onEdit={(id) => setForm({ mode: 'edit', id })}
				onOpen={() => {
					recordVisit(i.id);
					setLightbox(lightboxIndex);
				}}
				selecting={selecting}
				selected={selected.has(i.id)}
				onToggleSelect={() => toggleSelect(i.id)}
				draggable={canDrag}
				dragging={dragId === i.id}
				dragOver={dragOverId === i.id}
				onDragStart={() => setDragId(i.id)}
				onDragOver={(e) => {
					if (canDrag) {
						e.preventDefault();
						setDragOverId(i.id);
					}
				}}
				onDrop={() => handleDrop(i.id)}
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
				.filter((s) => /^https?:\/\//i.test(s) || /^data:image\//i.test(s));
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

	// 命令面板/全局触发的「新建图片」请求
	useEffect(() => {
		if (addRequest === 'image') {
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
		else setSelected(new Set(shown.map((i) => i.id)));
	}

	function batchMove(cat: string) {
		moveImages([...selected], cat);
		show(t('moved'));
		clearSelection();
	}

	function batchAddTag(tag: string) {
		addTagImages([...selected], tag);
		show(t('tagAdded'));
		clearSelection();
	}

	function batchFavorite() {
		setFavoriteImages([...selected], true);
		show(t('favorited'));
		clearSelection();
	}

	function batchDelete() {
		deleteImages([...selected]);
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
				.filter((s) => /^https?:\/\//i.test(s) || /^data:image\//i.test(s));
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
					categories={vault.imageCategories}
					counts={counts}
					total={vault.images.length}
					favoriteCount={favoriteCount}
					active={category}
					onSelect={setCategory}
					onManage={() => setManaging(true)}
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
					<select value={sort} onChange={(e) => setSort(e.target.value as SortMode)} aria-label={t('sortLabel')}>
						<option value='newest'>{t('sortNewest')}</option>
						<option value='updated'>{t('sortUpdated')}</option>
						<option value='name'>{t('sortName')}</option>
						<option value='manual'>{t('sortManual')}</option>
						<option value='frequent'>{t('sortFrequent')}</option>
					</select>
					<button type='button' className={`btn${selecting ? ' btn--primary' : ''}`} onClick={() => (selecting ? clearSelection() : setSelecting(true))}>
						<ListChecks size={16} /> {selecting ? t('cancelMultiSelect') : t('multiSelect')}
					</button>
					<button type='button' className='btn btn--batch' title={t('batchAddImage')} aria-label={t('batchAddImage')} onClick={() => openBatch()}>
						<ListPlus size={16} /> <span className='btn-label'>{t('batchAddImage')}</span>
					</button>
					<button type='button' className='btn btn--primary btn--add' onClick={() => openAdd()}>
						<Plus size={16} /> {t('addImage')}
					</button>
				</div>
			</div>

			{!vault.images.length ? (
				<EmptyState
					title={t('noImagesTitle')}
					hint={t('noImagesHint')}
					action={{ label: t('addImage'), onClick: () => openAdd() }}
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
									<div className='grid'>
										{g.items.map((i) => renderCard(i, timelineSorted.findIndex((x) => x.id === i.id)))}
									</div>
								</section>
							))}
						</div>
					) : (
						<>
							<div className='grid'>{visible.map((i, idx) => renderCard(i, idx))}</div>
							{enabled && <div ref={sentinelRef} className='list-sentinel' aria-hidden='true' />}
						</>
					)}
				</>
			)}

			{form && (
				<ImageForm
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
				<ImageBatchForm
					defaultCategory={category && category !== 'favorites' ? category : undefined}
					initialUrls={batchUrls}
					onClose={() => {
						setBatchForm(false);
						setBatchUrls(undefined);
					}}
				/>
			)}
			{managing && <CategoryManager onClose={() => setManaging(false)} />}
			{lightbox !== null && !selecting && (
				<Lightbox
					items={lightboxItems}
					index={lightbox}
					categoryOf={(id) => catById.get(id)}
					onClose={() => setLightbox(null)}
					onNavigate={setLightbox}
					onEdit={(id) => {
						setLightbox(null);
						setForm({ mode: 'edit', id });
					}}
				/>
			)}
			{selecting && (
				<BatchBar
					count={selected.size}
					total={shown.length}
					allSelected={allSelected}
					categories={vault.imageCategories.map((c) => ({ id: c.id, name: c.name }))}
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
			{vault.images.length > 0 && !selecting && (
				<button type='button' className='fab' aria-label={t('addImage')} onClick={() => openAdd()}>
					<Plus size={24} />
				</button>
			)}
			{confirmDelete && (
				<ConfirmDialog
					title={t('batchDelete')}
					message={t('confirmDeleteImages', { n: selected.size })}
					onClose={() => setConfirmDelete(false)}
					actions={[{ label: t('del'), variant: 'danger', onClick: batchDelete }]}
				/>
			)}
		</section>
	);
}
