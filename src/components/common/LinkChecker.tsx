import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, HelpCircle, RotateCw, SearchCheck, Trash2 } from 'lucide-react';
import type { CheckResult } from '../../services/checkLink';
import { checkLink, runWithConcurrency } from '../../services/checkLink';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
import { Modal } from './Modal';

interface Target {
	kind: 'image' | 'file';
	id: string;
	name: string;
	url: string;
}

const STATUS_META = {
	broken: { icon: AlertTriangle, label: '失效', cls: 'link-status--broken' },
	unknown: { icon: HelpCircle, label: '无法确认', cls: 'link-status--unknown' },
	ok: { icon: CheckCircle2, label: '正常', cls: 'link-status--ok' },
} as const;

export function LinkChecker({ onClose }: { onClose: () => void }) {
	const deleteImage = useVaultStore((s) => s.deleteImage);
	const deleteFile = useVaultStore((s) => s.deleteFile);
	const show = useToastStore((s) => s.show);

	const [targets, setTargets] = useState<Target[]>(() => {
		const v = useVaultStore.getState().vault;
		return [
			...v.images.map((i) => ({ kind: 'image' as const, id: i.id, name: i.name, url: i.url })),
			...v.files.map((f) => ({ kind: 'file' as const, id: f.id, name: f.name, url: f.url })),
		];
	});
	const [results, setResults] = useState<Map<string, CheckResult>>(new Map());
	const [running, setRunning] = useState(true);
	const [done, setDone] = useState(0);
	const seqRef = useRef(0);

	function run(list: Target[]) {
		const seq = ++seqRef.current;
		setRunning(true);
		setDone(0);
		setResults(new Map());
		void runWithConcurrency(
			list,
			async (t) => ({ t, r: await checkLink(t.url, t.kind) }),
			6,
			(d) => setDone(d),
		).then((res) => {
			if (seq !== seqRef.current) return;
			const m = new Map<string, CheckResult>();
			for (const { t, r } of res) m.set(t.id, r);
			setResults(m);
			setRunning(false);
		});
	}

	useEffect(() => {
		run(targets);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const list = targets.map((t) => ({ t, result: results.get(t.id) ?? null }));
	const broken = list.filter((x) => x.result?.status === 'broken');
	const unknown = list.filter((x) => x.result?.status === 'unknown');
	const okCount = list.filter((x) => x.result?.status === 'ok').length;

	function remove(t: Target) {
		if (t.kind === 'image') deleteImage(t.id);
		else deleteFile(t.id);
		show('已删除，点击撤销', { undo: true });
		setTargets((prev) => prev.filter((x) => x.id !== t.id));
		setResults((prev) => {
			const m = new Map(prev);
			m.delete(t.id);
			return m;
		});
	}

	function renderRow({ t, result }: { t: Target; result: CheckResult | null }) {
		const meta = result ? STATUS_META[result.status] : null;
		return (
			<li key={t.id} className='link-check-row'>
				<span className={`file-badge file-badge--${t.kind}`}>{t.kind === 'image' ? '图' : '文'}</span>
				<div className='link-check-info'>
					<strong title={t.name}>{t.name}</strong>
					<small title={t.url}>{t.url}</small>
				</div>
				<span className={`link-status ${meta?.cls ?? ''}`}>
					{meta ? (
						<>
							{meta.icon && <meta.icon size={14} />}
							{meta.label}
							{result?.http ? ` · HTTP ${result.http}` : ''}
						</>
					) : (
						'检测中…'
					)}
				</span>
				<div className='link-check-actions'>
					<a className='icon-btn' href={t.url} target='_blank' rel='noopener noreferrer' title='打开' aria-label='打开'>
						<ExternalLink size={16} />
					</a>
					<button type='button' className='icon-btn danger' title='删除' aria-label='删除' onClick={() => remove(t)}>
						<Trash2 size={16} />
					</button>
				</div>
			</li>
		);
	}

	return (
		<Modal title='失效链接检测' onClose={onClose} wide>
			<div className='link-check'>
				<div className='link-check-toolbar'>
					<p>
						共 {targets.length} 条：
						<span className='link-status link-status--broken'>{broken.length} 失效</span>
						<span className='link-status link-status--unknown'>{unknown.length} 无法确认</span>
						<span className='link-status link-status--ok'>{okCount} 正常</span>
						{running && <span className='link-status'>检测中 {done}/{targets.length}…</span>}
					</p>
					<button type='button' className='btn' onClick={() => run(targets)} disabled={running}>
						<RotateCw size={15} /> 重新检测
					</button>
				</div>

				{targets.length === 0 ? (
					<p className='link-check-empty'>资源库为空，没有可检测的链接。</p>
				) : running && done === 0 ? (
					<div className='skeleton skeleton--block' aria-label='正在检测' />
				) : (
					<>
						{broken.length > 0 && (
							<section>
								<h3 className='link-check-group'>
									<SearchCheck size={16} /> 失效链接 · {broken.length}
								</h3>
								<ul className='link-check-list'>{broken.map(renderRow)}</ul>
							</section>
						)}
						{unknown.length > 0 && (
							<section>
								<h3 className='link-check-group'>
									<HelpCircle size={16} /> 无法确认 · {unknown.length}
								</h3>
								<p className='link-check-hint'>源站未开放跨域访问或网络受限，无法自动判断，建议手动点开确认。</p>
								<ul className='link-check-list'>{unknown.map(renderRow)}</ul>
							</section>
						)}
						{broken.length === 0 && unknown.length === 0 && (
							<p className='link-check-empty'>所有链接均正常，未发现失效。</p>
						)}
					</>
				)}
			</div>
		</Modal>
	);
}
