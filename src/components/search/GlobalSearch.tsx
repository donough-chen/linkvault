import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { CopyCheck, Download, FileText, History, Images, Moon, RefreshCw, Search as SearchIcon, SearchCheck, Settings, X } from 'lucide-react';
import { searchVault, type SearchHit } from '../../models/search';
import { clearSearches, readRecent, recordSearch, recordVisit, removeSearch as removeSearchEntry, type Recent } from '../../services/recent';
import { downloadJson } from '../../services/storage';
import { useVaultStore } from '../../store/vaultStore';
import { useUiStore } from '../../store/uiStore';
import { useVisitStatsStore } from '../../store/visitStatsStore';
import { useShortcutsStore } from '../../store/shortcutsStore';
import { useSyncStore } from '../../store/syncStore';
import { useToastStore } from '../../store/toastStore';
import { useT } from '../../i18n';

function disk(): Pick<Storage, 'getItem' | 'setItem'> | null {
	return typeof localStorage === 'undefined' ? null : localStorage;
}

interface Command {
	id: string;
	label: string;
	hint?: string;
	icon: ReactNode;
	keywords: string[];
	run: () => void;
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
	const navigate = useNavigate();
	const vault = useVaultStore((s) => s.vault);
	const theme = useVaultStore((s) => s.vault.settings.theme);
	const updateSettings = useVaultStore((s) => s.updateSettings);
	const openPreview = useUiStore((s) => s.openPreview);
	const openSettings = useUiStore((s) => s.openSettings);
	const openLinkChecker = useUiStore((s) => s.openLinkChecker);
	const openDuplicateChecker = useUiStore((s) => s.openDuplicateChecker);
	const requestAdd = useUiStore((s) => s.requestAdd);
	const sync = useSyncStore((s) => s.sync);
	const show = useToastStore((s) => s.show);
	const { t } = useT();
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

	// 命令面板（输入 `>` 触发）：除搜索外的常用操作。
	const themeName = theme === 'light' ? t('themeLight') : theme === 'dark' ? t('themeDark') : t('themeAuto');
	const commands = useMemo<Command[]>(() => {
		const nextTheme = theme === 'light' ? 'dark' : theme === 'dark' ? 'auto' : 'light';
		return [
			{ id: 'add-image', label: t('cmdAddImage'), hint: t('cmdAddImageHint'), icon: <Images size={15} />, keywords: ['image', 'add', '图片', '新建', 'new'], run: () => { requestAdd('image'); navigate('/images'); } },
			{ id: 'add-file', label: t('cmdAddFile'), hint: t('cmdAddFileHint'), icon: <FileText size={15} />, keywords: ['file', '文件', '新建', 'new'], run: () => { requestAdd('file'); navigate('/files'); } },
			{ id: 'settings', label: t('cmdSettings'), icon: <Settings size={15} />, keywords: ['settings', '设置', 'set'], run: openSettings },
			{ id: 'theme', label: t('cmdTheme'), hint: t('cmdThemeHint', { theme: themeName }), icon: <Moon size={15} />, keywords: ['theme', '主题', 'dark', 'light', '深色', '浅色'], run: () => updateSettings({ theme: nextTheme }) },
			{ id: 'link-checker', label: t('cmdLinkChecker'), icon: <SearchCheck size={15} />, keywords: ['link', 'check', '失效', '检测'], run: openLinkChecker },
			{ id: 'duplicate', label: t('cmdDuplicate'), icon: <CopyCheck size={15} />, keywords: ['duplicate', '重复'], run: openDuplicateChecker },
			{ id: 'sync', label: t('cmdSync'), icon: <RefreshCw size={15} />, keywords: ['sync', '同步'], run: () => void sync() },
			{
				id: 'export',
				label: t('cmdExport'),
				hint: t('cmdExportHint'),
				icon: <Download size={15} />,
				keywords: ['export', '导出', '备份'],
				run: () => {
					const v = useVaultStore.getState().vault;
					downloadJson(JSON.stringify(v, null, 2), `linkvault-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}.json`);
					show(t('exported'));
				},
			},
		];
	}, [theme, themeName, t, navigate, openSettings, openLinkChecker, openDuplicateChecker, requestAdd, updateSettings, sync, show]);

	const isCommand = query.startsWith('>');
	const commandQuery = isCommand ? query.slice(1).trim().toLowerCase() : '';
	const matchedCommands = useMemo(() => {
		if (!isCommand) return [];
		if (!commandQuery) return commands;
		return commands.filter((c) => c.label.toLowerCase().includes(commandQuery) || c.keywords.some((k) => k.includes(commandQuery)));
	}, [isCommand, commandQuery, commands]);

	useEffect(() => setActive(0), [query]);

	useEffect(() => {
		const onKey = (e: globalThis.KeyboardEvent) => {
			const el = e.target as HTMLElement | null;
			const inField = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
			const searchKey = useShortcutsStore.getState().config.search;
			if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				inputRef.current?.focus();
				setOpen(true);
			} else if (e.key.toLowerCase() === searchKey.toLowerCase() && !inField) {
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
		useVisitStatsStore.getState().record(hit.item.id);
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

	function runCommand(c: Command) {
		setOpen(false);
		setQuery('');
		c.run();
	}

	function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
		const listLen = isCommand ? matchedCommands.length : flat.length;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			setActive((a) => Math.min(a + 1, listLen - 1));
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			setActive((a) => Math.max(a - 1, 0));
		} else if (e.key === 'Enter') {
			if (isCommand) {
				const c = matchedCommands[active];
				if (c) runCommand(c);
			} else {
				const hit = flat[active];
				if (hit) openHit(hit);
			}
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

	const showCommands = open && isCommand;
	const showResults = open && !isCommand && query.trim().length > 0;
	const showRecents = open && !isCommand && query.trim().length === 0 && (recents.searches.length > 0 || visitHits.length > 0);

	return (
		<div className='search' ref={rootRef}>
			<SearchIcon size={16} className='search-icon' />
			<input
				ref={inputRef}
				value={query}
				placeholder={t('searchPlaceholder')}
				onChange={(e) => {
					setQuery(e.target.value);
					setOpen(true);
				}}
				onFocus={() => {
					setOpen(true);
					setRecents(readRecent(disk()));
				}}
				onKeyDown={onKeyDown}
				aria-label={t('globalSearch')}
			/>
			{query && (
				<button
					type='button'
					className='search-clear'
					aria-label={t('clear')}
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

			{showCommands && (
				<div className='palette' role='listbox'>
					<div className='palette-group-title'>{t('commandsHint')}</div>
					{matchedCommands.length === 0 ? (
						<div className='palette-empty'>{t('noMatchCommand')}</div>
					) : (
						matchedCommands.map((c, i) => (
							<button
								key={c.id}
								type='button'
								className={`palette-item${i === active ? ' active' : ''}`}
								onMouseDown={(e) => {
									e.preventDefault();
									runCommand(c);
								}}
								onMouseEnter={() => setActive(i)}
							>
								<span className='palette-icon'>{c.icon}</span>
								<span className='palette-name'>{c.label}</span>
								{c.hint && <span className='palette-url'>{c.hint}</span>}
							</button>
						))
					)}
				</div>
			)}

			{showRecents && (
				<div className='palette' role='listbox'>
					{recents.searches.length > 0 && (
						<div className='palette-group'>
							<div className='palette-group-title'>
								{t('recentSearches')}
								<button type='button' className='recents-clear' onClick={handleClearSearches}>
									{t('clear')}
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
										aria-label={t('removeSearch', { term })}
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
							<div className='palette-group-title'>{t('recentVisits')}</div>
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
						<div className='palette-empty'>{t('noMatchResult', { q: query })}</div>
					) : (
						<>
							{imageCount > 0 && (
								<div className='palette-group'>
									<div className='palette-group-title'>{t('imageResults', { n: result.images.length })}</div>
									{result.images.map((h, i) => renderItem(h, i))}
								</div>
							)}
							{result.files.length > 0 && (
								<div className='palette-group'>
									<div className='palette-group-title'>{t('fileResults', { n: result.files.length })}</div>
									{result.files.map((h, i) => renderItem(h, imageCount + i))}
								</div>
							)}
							<div className='palette-footer'>{t('searchFooter', { n: result.total })}</div>
						</>
					)}
				</div>
			)}
		</div>
	);
}
