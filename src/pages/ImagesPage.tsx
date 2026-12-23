import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useVaultStore } from '../store/vaultStore';
import { CategoryChips } from '../components/layout/CategoryChips';
import { ImageCard } from '../components/image/ImageCard';
import { ImageForm } from '../components/image/ImageForm';
import { CategoryManager } from '../components/image/CategoryManager';
import { Lightbox } from '../components/image/Lightbox';
import { EmptyState } from '../components/common/EmptyState';

type SortMode = 'newest' | 'updated' | 'name' | 'manual';

export function ImagesPage() {
	const vault = useVaultStore((s) => s.vault);
	const [category, setCategory] = useState('');
	const [tag, setTag] = useState('');
	const [sort, setSort] = useState<SortMode>('newest');
	const [form, setForm] = useState<null | { mode: 'add' } | { mode: 'edit'; id: string }>(null);
	const [initialUrl, setInitialUrl] = useState<string | undefined>();
	const [managing, setManaging] = useState(false);
	const [lightbox, setLightbox] = useState<number | null>(null);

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
			default:
				return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
		}
	}, [vault.images, category, tag, sort]);

	const editingItem = form?.mode === 'edit' ? vault.images.find((i) => i.id === form.id) : undefined;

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
					categories={vault.imageCategories}
					counts={counts}
					total={vault.images.length}
					favoriteCount={favoriteCount}
					active={category}
					onSelect={setCategory}
					onManage={() => setManaging(true)}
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
					<select value={sort} onChange={(e) => setSort(e.target.value as SortMode)} aria-label='排序方式'>
						<option value='newest'>最新添加</option>
						<option value='updated'>最近修改</option>
						<option value='name'>名称 A→Z</option>
						<option value='manual'>手动排序</option>
					</select>
					<button type='button' className='btn btn--primary' onClick={() => openAdd()}>
						<Plus size={16} /> 添加图片
					</button>
				</div>
			</div>

			{!vault.images.length ? (
				<EmptyState
					title='还没有收藏'
					hint='添加第一张图片链接，开始建立你的资源库。'
					action={{ label: '添加图片', onClick: () => openAdd() }}
				/>
			) : !shown.length ? (
				<EmptyState
					title='没有匹配的内容'
					hint='试试清除筛选，或添加一张图片。'
					action={{ label: '清除筛选', onClick: () => { setCategory(''); setTag(''); } }}
				/>
			) : (
				<div className='grid'>
					{shown.map((i, idx) => (
						<ImageCard key={i.id} item={i} category={catById.get(i.category)} onEdit={(id) => setForm({ mode: 'edit', id })} onOpen={() => setLightbox(idx)} />
					))}
				</div>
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
			{managing && <CategoryManager onClose={() => setManaging(false)} />}
			{lightbox !== null && (
				<Lightbox
					items={shown}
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
			{vault.images.length > 0 && (
				<button type='button' className='fab' aria-label='添加图片' onClick={() => openAdd()}>
					<Plus size={24} />
				</button>
			)}
		</section>
	);
}
