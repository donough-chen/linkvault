import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, HelpCircle, RotateCw, SearchCheck, Trash2 } from 'lucide-react';
import type { CheckResult } from '../../services/checkLink';
import { checkLink, runWithConcurrency } from '../../services/checkLink';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
import { useT } from '../../i18n';
import { Modal } from './Modal';

interface Target {
	kind: 'image' | 'file';
	id: string;
	name: string;
	url: string;
}

const STATUS_META = {
	broken: { icon: AlertTriangle, labelKey: 'brokenStatus' as const, cls: 'link-status--broken' },
	unknown: { icon: HelpCircle, labelKey: 'unknownStatus' as const, cls: 'link-status--unknown' },
	ok: { icon: CheckCircle2, labelKey: 'okStatus' as const, cls: 'link-status--ok' },
} as const;

export function LinkChecker({ onClose }: { onClose: () => void }) {
	const deleteImage = useVaultStore((s) => s.deleteImage);
	const deleteFile = useVaultStore((s) => s.deleteFile);
	const show = useToastStore((s) => s.show);
	const { t } = useT();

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
			async (target) => ({ t: target, r: await checkLink(target.url, target.kind) }),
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

	function remove(target: Target) {
		if (target.kind === 'image') deleteImage(target.id);
		else deleteFile(target.id);
		show(t('deletedUndo'), { undo: true });
		setTargets((prev) => prev.filter((x) => x.id !== target.id));
		setResults((prev) => {
			const m = new Map(prev);
			m.delete(target.id);
			return m;
		});
	}

	function renderRow({ t: target, result }: { t: Target; result: CheckResult | null }) {
		const meta = result ? STATUS_META[result.status] : null;
		return (
			<li key={target.id} className='link-check-row'>
				<span className={`file-badge file-badge--${target.kind}`}>{target.kind === 'image' ? t('imgBadge') : t('fileBadge')}</span>
				<div className='link-check-info'>
					<strong title={target.name}>{target.name}</strong>
					<small title={target.url}>{target.url}</small>
				</div>
				<span className={`link-status ${meta?.cls ?? ''}`}>
					{meta ? (
						<>
							{meta.icon && <meta.icon size={14} />}
							{t(meta.labelKey)}
							{result?.http ? ` · HTTP ${result.http}` : ''}
						</>
					) : (
						t('checking')
					)}
				</span>
				<div className='link-check-actions'>
					<a className='icon-btn' href={target.url} target='_blank' rel='noopener noreferrer' title={t('open')} aria-label={t('open')}>
						<ExternalLink size={16} />
					</a>
					<button type='button' className='icon-btn danger' title={t('del')} aria-label={t('del')} onClick={() => remove(target)}>
						<Trash2 size={16} />
					</button>
				</div>
			</li>
		);
	}

	return (
		<Modal title={t('linkCheckerTitle')} onClose={onClose} wide>
			<div className='link-check'>
				<div className='link-check-toolbar'>
					<p>
						{t('totalLinks', { n: targets.length })}
						<span className='link-status link-status--broken'>{broken.length} {t('brokenStatus')}</span>
						<span className='link-status link-status--unknown'>{unknown.length} {t('unknownStatus')}</span>
						<span className='link-status link-status--ok'>{okCount} {t('okStatus')}</span>
						{running && <span className='link-status'>{t('checkingProgress', { done, total: targets.length })}</span>}
					</p>
					<button type='button' className='btn' onClick={() => run(targets)} disabled={running}>
						<RotateCw size={15} /> {t('recheck')}
					</button>
				</div>

				{targets.length === 0 ? (
					<p className='link-check-empty'>{t('emptyLibrary')}</p>
				) : running && done === 0 ? (
					<div className='skeleton skeleton--block' aria-label={t('checking')} />
				) : (
					<>
						{broken.length > 0 && (
							<section>
								<h3 className='link-check-group'>
									<SearchCheck size={16} /> {t('brokenLinks', { n: broken.length })}
								</h3>
								<ul className='link-check-list'>{broken.map(renderRow)}</ul>
							</section>
						)}
						{unknown.length > 0 && (
							<section>
								<h3 className='link-check-group'>
									<HelpCircle size={16} /> {t('unknownLinks', { n: unknown.length })}
								</h3>
								<p className='link-check-hint'>{t('unknownHint')}</p>
								<ul className='link-check-list'>{unknown.map(renderRow)}</ul>
							</section>
						)}
						{broken.length === 0 && unknown.length === 0 && (
							<p className='link-check-empty'>{t('allOk')}</p>
						)}
					</>
				)}
			</div>
		</Modal>
	);
}
