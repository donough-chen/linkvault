import { useEffect, useRef, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { parseVault, type Vault } from './models/vault';
import { DRAFT_KEY, downloadJson, readDraft, saveLocal, type Draft } from './services/storage';

function Gallery({ vault, kind }: { vault: Vault; kind: 'images' | 'files' }) {
	const [category, setCategory] = useState('');
	const images = kind === 'images';
	const categories = images ? vault.imageCategories : vault.fileCategories;
	const items = vault[kind];
	const selected = categories.some((c) => c.id === category) ? category : '';
	const shown = selected ? items.filter((i) => i.category === selected) : items;

	return (
		<section>
			<h1>{images ? '图片收藏' : '文件书架'}</h1>
			<div className='chips' aria-label='分类筛选'>
				<button aria-pressed={!selected} onClick={() => setCategory('')}>
					全部 · {items.length}
				</button>
				{categories.map((c) => (
					<button key={c.id} aria-pressed={selected === c.id} onClick={() => setCategory(c.id)}>
						{c.name}
					</button>
				))}
			</div>

			{!shown.length ? (
				<div className='empty'>
					<h2>{items.length ? '这个分类还是空的' : '还没有收藏'}</h2>
					<p>{items.length ? '试试查看其他分类。' : '从上方导入 LinkVault JSON，开始浏览你的收藏。'}</p>
					{items.length > 0 && <button onClick={() => setCategory('')}>查看全部</button>}
				</div>
			) : (
				<div className={images ? 'grid' : 'list'}>
					{shown.map((i) => (
						<article key={i.id}>
							{images && <Thumbnail key={i.url} url={i.url} name={i.name} />}
							<div className='detail'>
								<strong>{i.name}</strong>
								<small>
									{[categories.find((c) => c.id === i.category)?.name, i.format?.toUpperCase(), i.size == null ? '' : `${(i.size / 1024).toFixed(1)} KB`]
										.filter(Boolean)
										.join(' · ')}
								</small>
								{/^https?:\/\//i.test(i.url) && (
									<a href={i.url} target='_blank' rel='noopener noreferrer'>
										打开源链接 ↗
									</a>
								)}
							</div>
						</article>
					))}
				</div>
			)}
		</section>
	);
}

function Thumbnail({ url, name }: { url: string; name: string }) {
	const [failed, setFailed] = useState(false);
	return failed ? (
		<div className='thumb fallback'>
			链接可能已失效
			<button onClick={() => setFailed(false)}>重试</button>
		</div>
	) : (
		<img className='thumb' src={url} loading='lazy' decoding='async' alt={name} onError={() => setFailed(true)} />
	);
}

export default function App() {
	const [draft, setDraft] = useState<Draft | null>(() => {
		try {
			return readDraft(localStorage);
		} catch {
			return null;
		}
	});
	const [status, setStatus] = useState('');
	const picker = useRef<HTMLInputElement>(null);

	useEffect(() => {
		document.documentElement.dataset.theme = draft?.vault.settings.theme ?? 'auto';
	}, [draft?.vault.settings.theme]);

	async function importFile(file: File) {
		try {
			const next = parseVault(await file.text());
			if (
				!window.confirm(
					`导入 ${next.images.length} 张图片和 ${next.files.length} 个文件？\n` + '这会替换本机整个资源库。若要保留当前内容，请先取消并导出备份。',
				)
			)
				return;

			const result = saveLocal(localStorage, next);
			setDraft(result);
			setStatus('已导入，数据已保存在本机。');
		} catch (error) {
			setStatus(error instanceof Error ? `导入失败，原数据未被覆盖。${error.message}` : '导入失败，请检查文件及浏览器存储空间。');
		}
	}

	function exportData() {
		try {
			const raw = draft ? JSON.stringify(draft.vault, null, 2) : localStorage.getItem(DRAFT_KEY);
			if (raw === null) throw new Error();
			const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
			downloadJson(raw, draft ? `linkvault-${date}.json` : 'linkvault-draft-recovery.json');
		} catch {
			setStatus('无法读取或导出本机数据，请检查浏览器存储权限。');
		}
	}

	return (
		<>
			<header>
				<div className='bar'>
					<b>LinkVault</b>
					<nav aria-label='资源类型'>
						<NavLink to='/images'>图片</NavLink>
						<NavLink to='/files'>文件</NavLink>
					</nav>
					<small>未连接 Gist · 本地模式</small>
				</div>
			</header>
			<main>
				<div className='actions'>
					<button onClick={() => picker.current?.click()}>导入 JSON</button>
					<button onClick={exportData}>{draft ? '导出备份' : '导出原始草稿'}</button>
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
				</div>
				<p role='status'>{status}</p>
				{!draft ? (
					<section role='alert'>
						<h1>未能读取本机资源库</h1>
						<p>没有覆盖已有记录。请先导出原始草稿，再尝试导入有效备份。</p>
					</section>
				) : (
					<Routes>
						<Route path='/images' element={<Gallery key='images' vault={draft.vault} kind='images' />} />
						<Route path='/files' element={<Gallery key='files' vault={draft.vault} kind='files' />} />
						<Route path='*' element={<Navigate to='/images' replace />} />
					</Routes>
				)}
			</main>
		</>
	);
}
