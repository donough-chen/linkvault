import { useMemo, useState, type FormEvent } from 'react';
import { Check, Link2, TriangleAlert } from 'lucide-react';
import { defaultOpenMode, extractFileName, formatForCategory, inferFileCategory, inferFormat } from '../../services/metadata';
import { useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
import { useT } from '../../i18n';
import { Modal } from '../common/Modal';

interface FileBatchFormProps {
	defaultCategory?: string;
	initialUrls?: string[];
	onClose: () => void;
}

function isHttpUrl(value: string): boolean {
	return /^https?:\/\//i.test(value);
}

type EntryKind = 'add' | 'duplicate' | 'invalid';

interface Entry {
	url: string;
	name: string;
	format?: string;
	category: string;
	openMode: 'external' | 'preview';
	kind: EntryKind;
	reason?: string;
}

export function FileBatchForm({ defaultCategory, initialUrls, onClose }: FileBatchFormProps) {
	const vault = useVaultStore((s) => s.vault);
	const addFiles = useVaultStore((s) => s.addFiles);
	const show = useToastStore((s) => s.show);
	const { t } = useT();

	const [text, setText] = useState((initialUrls ?? []).join('\n'));
	const [category, setCategory] = useState(defaultCategory ?? ''); // 空串 = 按扩展名自动分类
	const [tags, setTags] = useState('');
	const [includeDuplicates, setIncludeDuplicates] = useState(false);

	const existingUrls = useMemo(() => new Set(vault.files.map((f) => f.url)), [vault.files]);
	const catById = useMemo(() => new Map(vault.fileCategories.map((c) => [c.id, c])), [vault.fileCategories]);

	const entries = useMemo<Entry[]>(() => {
		const seen = new Set<string>();
		const result: Entry[] = [];
		for (const raw of text.split(/\r?\n/)) {
			const url = raw.trim();
			if (!url) continue;
			if (!isHttpUrl(url)) {
				result.push({ url, name: '', category: '', openMode: 'preview', kind: 'invalid', reason: t('invalidUrl') });
				continue;
			}
			if (seen.has(url)) {
				result.push({ url, name: extractFileName(url), format: inferFormat(url), category: '', openMode: 'preview', kind: 'duplicate', reason: t('batchRepeated') });
				continue;
			}
			seen.add(url);
			if (existingUrls.has(url)) {
				result.push({ url, name: extractFileName(url), format: inferFormat(url), category: '', openMode: 'preview', kind: 'duplicate', reason: t('batchExisting') });
				continue;
			}
			const cat = category || inferFileCategory(url);
			if (!cat) {
				result.push({ url, name: extractFileName(url), format: inferFormat(url), category: '', openMode: 'preview', kind: 'invalid', reason: t('batchNoCategory') });
				continue;
			}
			result.push({ url, name: extractFileName(url), format: formatForCategory(cat, inferFormat(url)), category: cat, openMode: defaultOpenMode(cat), kind: 'add' });
		}
		return result;
	}, [text, existingUrls, category, t]);

	const toAdd = useMemo(
		() => entries.filter((e) => e.kind === 'add' || (includeDuplicates && e.kind === 'duplicate')),
		[entries, includeDuplicates],
	);

	const addCount = toAdd.length;
	const skippedCount = entries.length - addCount;

	function submit(e: FormEvent) {
		e.preventDefault();
		if (!addCount) return;
		const tagList = tags.split(/[\s,，]+/).filter(Boolean);
		addFiles(
			toAdd.map((e) => ({
				name: e.name.trim() || e.url,
				url: e.url,
				category: e.category,
				format: e.format,
				openMode: e.openMode,
				tags: tagList,
			})),
		);
		show(t('filesAdded', { n: addCount }));
		onClose();
	}

	return (
		<Modal title={t('batchAddFileTitle')} onClose={onClose} wide>
			<form className='form' onSubmit={submit}>
				<label>
					<span className='field-label'>
						{t('batchFileUrlsLabel')} <span className='req'>*</span>
					</span>
					<textarea
						rows={8}
						value={text}
						autoFocus
						placeholder={t('batchFileUrlsPlaceholder')}
						onChange={(e) => setText(e.target.value)}
					/>
				</label>
				<p className='batch-hint'>{t('batchFileAddHint')}</p>

				<label>
					{t('categoryLabel')}
					<select value={category} onChange={(e) => setCategory(e.target.value)}>
						<option value=''>{t('batchAutoCategory')}</option>
						{vault.fileCategories.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name}
							</option>
						))}
					</select>
				</label>

				<label>
					{t('tagsLabel')}
					<input type='text' value={tags} placeholder={t('fileTagsPlaceholder')} onChange={(e) => setTags(e.target.value)} />
				</label>

				{entries.length > 0 && (
					<div className='batch-preview'>
						<div className='batch-preview-head'>
							<span>
								{t('batchDetected', { n: entries.length })}
								{skippedCount > 0 && <em> · {t('batchSkipped', { n: skippedCount })}</em>}
							</span>
							<label className='batch-include'>
								<input
									type='checkbox'
									checked={includeDuplicates}
									onChange={(e) => setIncludeDuplicates(e.target.checked)}
								/>
								{t('batchIncludeDuplicates')}
							</label>
						</div>
						<ul className='batch-preview-list'>
							{entries.map((e, idx) => (
								<li key={idx} className={`batch-item batch-item--${e.kind}`}>
									<span className='batch-item-status' aria-hidden>
										{e.kind === 'add' ? <Check size={13} /> : e.kind === 'duplicate' ? <Link2 size={13} /> : <TriangleAlert size={13} />}
									</span>
									<span className='batch-item-main'>
										<span className='batch-item-url'>{e.url}</span>
										{e.kind === 'add' && (
											<span className='batch-item-name'>
												{e.name}
												{e.category && <em className='batch-item-cat'> · {catById.get(e.category)?.name ?? e.category}</em>}
											</span>
										)}
										{e.reason && <span className='batch-item-reason'>{e.reason}</span>}
									</span>
								</li>
							))}
						</ul>
					</div>
				)}

				{addCount === 0 && entries.length > 0 && (
					<p className='form-warn' role='alert'>
						{t('batchNoValid')}
					</p>
				)}

				<footer className='confirm-actions'>
					<button type='submit' className='btn btn--primary' disabled={!addCount}>
						{t('batchAdd')} {addCount > 0 ? `(${addCount})` : ''}
					</button>
					<button type='button' className='btn btn--ghost' onClick={onClose}>
						{t('cancel')}
					</button>
				</footer>
			</form>
		</Modal>
	);
}
