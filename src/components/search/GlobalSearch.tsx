import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { FileText, History, Images, Search as SearchIcon, X } from 'lucide-react';
import { searchVault, type SearchHit } from '../../models/search';
import { clearSearches, readRecent, recordSearch, recordVisit, removeSearch as removeSearchEntry, type Recent } from '../../services/recent';
import { useVaultStore } from '../../store/vaultStore';
import { useUiStore } from '../../store/uiStore';

function disk(): Pick<Storage, 'getItem' | 'setItem'> | null {
	return typeof localStorage === 'undefined' ? null : localStorage;
}

function highlight(text: string, query: string): ReactNode {
	const words = query.trim().toLowerCase().split(/\s+/).filter((w) => w && !w.startsWith('#'));
	if (!words.length) return text;
	const lower = text.toLowerCase();
	const ranges: Array<[number, number]> = [];
	for (const w of words) {
		let idx = lower.indexOf(w);
		while (idx !== -1) {
			ranges.push([idx, idx + w.length]);
			idx = lower.indexOf(w, idx + w.length);
		}
	}
	if (!ranges.length) return text;
	ranges.sort((a, b) => a[0] - b[0]);
	const merged: Array<[number, number]> = [];
	for (const [s, e] of ranges) {
		const last = merged[merged.length - 1];
		if (last && s <= last[1]) last[1] = Math.max(last[1], e);
		else merged.push([s, e]);
	}
	const nodes: ReactNode[] = [];
	let pos = 0;
	merged.forEach(([s, e], i) => {
		if (s > pos) nodes.push(text.slice(pos, s));
		nodes.push(<mark key={i}>{text.slice(s, e)}</mark>);
		pos = e;
	});
	if (pos < text.length) nodes.push(text.slice(pos));
	return nodes;
}

export function GlobalSearch() {
	const vault = useVaultStore((s) => s.vault);
	const openPreview = useUiStore((s) => s.openPreview);
	const [query, setQuery] = useState('');
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(0);
	const [recents, setRecents] = useState<Recent>(() => readRecent(disk()));
	const inputRef = useRef<HTMLInputElement>(null);
	const rootRef = useRef<HTMLDivElement>(null);

	const result = useMemo(() => searchVault(vault, query), [vault, query]);
	const flat = useMemo(() => [...result.images, ...result.files], [result]);
	const imageCount = result.images.length;

	// 最近访问的条目（按 vault 当前数据解析，已删除的自动过滤）。
	const visitHits = useMemo<SearchHit[]>(() => {
		return recents.visits.flatMap((v) => {
			if (v.kind === 'image') {
				const item = vault.images.find((i) => i.id === v.id);
				return item ? [{ kind: 'image', item, score: 0 } as SearchHit] : [];
			}
			const item = vault.files.find((f) => f.id === v.id);
			return item ? [{ kind: 'file', item, score: 0 } as SearchHit] : [];
		});
	}, [recents.visits, vault]);

	useEffect(() => setActive(0), [query]);

	useEffect(() => {
		const onKey = (e: globalThis.KeyboardEvent) => {
			const el = e.target as HTMLElement | null;
			const inField = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
			if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				inputRef.current?.focus();
				setOpen(true);
			} else if (e.key === '/' && !inField) {
				e.preventDefault();
				inputRef.current?.focus();
				setOpen(true);
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	useEffect(() => {
		if (!open) return;
		const onDoc = (e: MouseEvent) => {
			if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener('mousedown', onDoc);
		return () => document.removeEventListener('mousedown', onDoc);
	}, [open]);

	function openHit(hit: SearchHit) {
		setOpen(false);
		recordSearch(disk(), query);
		recordVisit(disk(), hit.kind, hit.item.id);
		setRecents(readRecent(disk()));
		if (hit.kind === 'file' && hit.item.openMode === 'preview') openPreview(hit.item);
		else window.open(hit.item.url, '_blank', 'noopener,noreferrer');
	}

	function handleRemoveSearch(term: string) {
		setRecents(removeSearchEntry(disk(), term));
	}

	function handleClearSearches() {
		setRecents(clearSearches(disk()));
	}

	function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			setActive((a) => Math.min(a + 1, flat.length - 1));
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			setActive((a) => Math.max(a - 1, 0));
		} else if (e.key === 'Enter') {
			const hit = flat[active];
			if (hit) openHit(hit);
		} else if (e.key === 'Escape') {
			setOpen(false);
		}
	}

	function renderItem(hit: SearchHit, index: number) {
		const icon = hit.kind === 'image' ? <Images size={15} /> : <FileText size={15} />;
		return (
			<button
				type='button'
				key={hit.item.id}
				className={`palette-item${index === active ? ' active' : ''}`}
				onMouseDown={(e) => {
					e.preventDefault();
					openHit(hit);
				}}
				onMouseEnter={() => setActive(index)}
			>
				<span className='palette-icon'>{icon}</span>
				<span className='palette-name'>{highlight(hit.item.name, query)}</span>
				<span className='palette-url'>{hit.item.url}</span>
			</button>
		);
	}

	const showResults = open && query.trim().length > 0;
	const showRecents = open && query.trim().length === 0 && (recents.searches.length > 0 || visitHits.length > 0);

	return (
		<div className='search' ref={rootRef}>
			<SearchIcon size={16} className='search-icon' />
			<input
				ref={inputRef}
				value={query}
				placeholder='搜索图片与文件…'
				onChange={(e) => {
					setQuery(e.target.value);
					setOpen(true);
				}}
				onFocus={() => {
					setOpen(true);
					setRecents(readRecent(disk()));
				}}
				onKeyDown={onKeyDown}
				aria-label='全局搜索'
			/>
			{query && (
				<button
					type='button'
					className='search-clear'
					aria-label='清除'
					onClick={() => {
						setQuery('');
						setOpen(false);
						inputRef.current?.focus();
					}}
				>
					<X size={14} />
				</button>
			)}
			<kbd className='search-kbd'>⌘K</kbd>

			{showRecents && (
				<div className='palette' role='listbox'>
					{recents.searches.length > 0 && (
						<div className='palette-group'>
							<div className='palette-group-title'>
								最近搜索
								<button type='button' className='recents-clear' onClick={handleClearSearches}>
									清除
								</button>
							</div>
							{recents.searches.map((term) => (
								<div
									key={term}
									className='palette-item recent-item'
									onMouseDown={(e) => {
										e.preventDefault();
										setQuery(term);
										inputRef.current?.focus();
									}}
								>
									<span className='palette-icon'>
										<History size={15} />
									</span>
									<span className='palette-name'>{term}</span>
									<button
										type='button'
										className='recent-remove'
										aria-label={`删除搜索 ${term}`}
										onMouseDown={(e) => e.stopPropagation()}
										onClick={() => handleRemoveSearch(term)}
									>
										<X size={13} />
									</button>
								</div>
							))}
						</div>
					)}
					{visitHits.length > 0 && (
						<div className='palette-group'>
							<div className='palette-group-title'>最近访问</div>
							{visitHits.map((hit) => (
								<button
									type='button'
									key={`${hit.kind}-${hit.item.id}`}
									className='palette-item'
									onMouseDown={(e) => {
										e.preventDefault();
										openHit(hit);
									}}
								>
									<span className='palette-icon'>{hit.kind === 'image' ? <Images size={15} /> : <FileText size={15} />}</span>
									<span className='palette-name'>{hit.item.name}</span>
									<span className='palette-url'>{hit.item.url}</span>
								</button>
							))}
						</div>
					)}
				</div>
			)}

			{showResults && (
				<div className='palette' role='listbox'>
					{!result.total ? (
						<div className='palette-empty'>没有找到匹配「{query}」的内容</div>
					) : (
						<>
							{imageCount > 0 && (
								<div className='palette-group'>
									<div className='palette-group-title'>图片 · {result.images.length}</div>
									{result.images.map((h, i) => renderItem(h, i))}
								</div>
							)}
							{result.files.length > 0 && (
								<div className='palette-group'>
									<div className='palette-group-title'>文件 · {result.files.length}</div>
									{result.files.map((h, i) => renderItem(h, imageCount + i))}
								</div>
							)}
							<div className='palette-footer'>↑↓ 选择 · Enter 打开 · Esc 关闭 · 共 {result.total} 条</div>
						</>
					)}
				</div>
			)}
		</div>
	);
}
