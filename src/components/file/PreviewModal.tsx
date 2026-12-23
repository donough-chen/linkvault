import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, ExternalLink, Link2, RotateCw } from 'lucide-react';
import type { FileItem } from '../../models/vault';
import { fetchText } from '../../services/fetchFile';
import { copyText } from '../../utils/clipboard';
import { formatBytes } from '../../utils/format';
import { useToastStore } from '../../store/toastStore';
import { useT } from '../../i18n';
import { Modal } from '../common/Modal';
import { MarkdownViewer } from './renderers/MarkdownViewer';
import { MarkdownToc } from './renderers/MarkdownToc';
import { CodeViewer, TextViewer } from './renderers/CodeViewer';
import { JsonViewer } from './renderers/JsonViewer';
import { CsvViewer } from './renderers/CsvViewer';
import { extractHeadings } from '../../utils/markdown';

function formatJson(content: string): { text: string; error: string | null } {
	try {
		return { text: JSON.stringify(JSON.parse(content), null, 2), error: null };
	} catch {
		return { text: content, error: 'JSON 格式有误，已展示原文' };
	}
}

const LANG_BY_CATEGORY: Record<string, string> = {
	js: 'js',
	css: 'css',
	json: 'json',
	md: 'markdown',
	txt: 'txt',
};

type JsonMode = 'tree' | 'pretty' | 'min';

interface PreviewModalProps {
	item: FileItem;
	onClose: () => void;
}

export function PreviewModal({ item, onClose }: PreviewModalProps) {
	const show = useToastStore((s) => s.show);
	const { t } = useT();
	const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
	const [content, setContent] = useState('');
	const [errorMsg, setErrorMsg] = useState('');
	const [view, setView] = useState<'render' | 'source'>('render');
	const [jsonMode, setJsonMode] = useState<JsonMode>('tree');
	const mdRef = useRef<HTMLDivElement>(null);

	const category = item.category;
	const isMedia = category === 'video' || category === 'audio';

	async function load() {
		setStatus('loading');
		const result = await fetchText(item.url);
		if (!result.ok) {
			setErrorMsg(result.error ?? `HTTP ${result.status ?? ''}`.trim());
			setStatus('error');
			return;
		}
		setContent(result.content ?? '');
		setStatus('ready');
	}

	useEffect(() => {
		if (isMedia) {
			setContent('');
			setStatus('ready');
			return;
		}
		void load();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [item.url, isMedia]);

	const lang = LANG_BY_CATEGORY[category] ?? item.format;
	const json = category === 'json' ? formatJson(content) : null;
	const renderedText = json ? json.text : content;

	const jsonParsed = useMemo(() => {
		if (category !== 'json') return { error: null as string | null, value: undefined as unknown };
		try {
			return { error: null, value: JSON.parse(content) as unknown };
		} catch {
			return { error: 'JSON 格式有误，已展示原文', value: undefined as unknown };
		}
	}, [category, content]);

	const minifiedJson = jsonParsed.value === undefined ? '' : JSON.stringify(jsonParsed.value);

	const headings = useMemo(() => (category === 'md' ? extractHeadings(content) : []), [category, content]);

	async function copySource() {
		const ok = await copyText(content);
		show(ok ? t('copiedSource') : t('copyFailedShort'));
	}

	async function copyRendered() {
		const text = category === 'md' ? (mdRef.current?.textContent ?? '') : renderedText;
		const ok = await copyText(text);
		show(ok ? t('copiedRendered') : t('copyFailedShort'));
	}

	async function copyMinified() {
		const ok = await copyText(minifiedJson);
		show(ok ? t('copiedMinified') : t('copyFailedShort'));
	}

	async function copyLink() {
		const ok = await copyText(item.url);
		show(ok ? t('copiedLink') : t('copyFailedShort'));
	}

	function renderBody() {
		if (status === 'loading') return <div className='skeleton skeleton--block' aria-label={t('loading')} />;
		if (status === 'error')
			return (
				<div className='preview-error'>
					<p>{t('previewFailed', { msg: errorMsg })}</p>
					<div className='preview-error-actions'>
						<a className='btn btn--primary' href={item.url} target='_blank' rel='noopener noreferrer'>
							<ExternalLink size={15} /> {t('openNewTab')}
						</a>
						<button type='button' className='btn' onClick={copyLink}>
							<Link2 size={15} /> {t('copyLink')}
						</button>
						<button type='button' className='btn' onClick={() => void load()}>
							<RotateCw size={15} /> {t('retry')}
						</button>
					</div>
				</div>
			);

		switch (category) {
			case 'md':
				return (
					<div className='md-layout'>
						{headings.length > 0 && <MarkdownToc headings={headings} />}
						<div className='md-main'>
							{view === 'source' ? (
								<CodeViewer content={content} language='markdown' />
							) : (
								<MarkdownViewer content={content} headings={headings} innerRef={mdRef} />
							)}
						</div>
					</div>
				);
			case 'txt':
				return <TextViewer content={content} />;
			case 'json':
				return (
					<div className='json-wrap'>
						{json?.error && (
							<p className='form-warn' role='alert'>
								{t('jsonInvalid')}
							</p>
						)}
						<div className='json-toolbar'>
							<button type='button' className={`btn btn--sm${jsonMode === 'tree' ? ' btn--primary' : ''}`} onClick={() => setJsonMode('tree')}>
								{t('fold')}
							</button>
							<button type='button' className={`btn btn--sm${jsonMode === 'pretty' ? ' btn--primary' : ''}`} onClick={() => setJsonMode('pretty')}>
								{t('pretty')}
							</button>
							<button type='button' className={`btn btn--sm${jsonMode === 'min' ? ' btn--primary' : ''}`} onClick={() => setJsonMode('min')}>
								{t('min')}
							</button>
							{jsonParsed.value !== undefined && (
								<button type='button' className='btn btn--sm' onClick={copyMinified}>
									{t('copyMin')}
								</button>
							)}
						</div>
						{jsonParsed.value === undefined ? (
							<CodeViewer content={content} language='json' />
						) : jsonMode === 'tree' ? (
							<JsonViewer value={jsonParsed.value} />
						) : jsonMode === 'pretty' ? (
							<CodeViewer content={json?.text ?? content} language='json' />
						) : (
							<pre className='code-view json-min'>{minifiedJson}</pre>
						)}
					</div>
				);
			case 'csv':
				return <CsvViewer content={content} />;
			case 'video':
				return <video className='media-player' controls src={item.url} />;
			case 'audio':
				return <audio className='media-player' controls src={item.url} />;
			default:
				return <CodeViewer content={content} language={lang} />;
		}
	}

	const hasText = status === 'ready' && !isMedia && content.length > 0;

	return (
		<Modal title={item.name} onClose={onClose} wide>
			<div className='preview'>
				<div className='preview-meta'>
					<span className='file-badge'>{(item.format ?? item.category).toUpperCase()}</span>
					<span className='preview-url' title={item.url}>
						{item.url}
					</span>
					<span className='preview-state'>
						{status === 'ready' ? (isMedia ? t('playable') : t('loadedBytes', { size: formatBytes(new Blob([content]).size) })) : status === 'loading' ? t('loading') : t('loadFailedLabel')}
					</span>
				</div>
				<div className='preview-body'>{renderBody()}</div>
				<footer className='preview-actions'>
					{status === 'ready' && category === 'md' && (
						<button type='button' className='btn' onClick={() => setView((v) => (v === 'render' ? 'source' : 'render'))}>
							{view === 'render' ? t('viewSource') : t('viewRendered')}
						</button>
					)}
					{hasText && (
						<>
							<button type='button' className='btn' onClick={copyRendered}>
								<Copy size={15} /> {t('copyRenderedContent')}
							</button>
							<button type='button' className='btn' onClick={copySource}>
								<Copy size={15} /> {t('copySource')}
							</button>
						</>
					)}
					<a className='btn' href={item.url} target='_blank' rel='noopener noreferrer'>
						<ExternalLink size={15} /> {t('openNewTab')}
					</a>
					<button type='button' className='btn' onClick={copyLink}>
						<Link2 size={15} /> {t('copyLink')}
					</button>
				</footer>
			</div>
		</Modal>
	);
}
