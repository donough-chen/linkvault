import { useMemo, useState, type FormEvent } from 'react';
import { Check, Link2, TriangleAlert } from 'lucide-react';
import { extractFileName, inferFormat } from '../../services/metadata';
import { useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
import { useT } from '../../i18n';
import { Modal } from '../common/Modal';

interface ImageBatchFormProps {
	defaultCategory?: string;
	initialUrls?: string[];
	onClose: () => void;
}

function isImageUrl(value: string): boolean {
	return /^https?:\/\//i.test(value) || /^data:image\//i.test(value);
}

type EntryKind = 'add' | 'duplicate' | 'invalid';

interface Entry {
	url: string;
	name: string;
	format?: string;
	kind: EntryKind;
	reason?: string;
}

export function ImageBatchForm({ defaultCategory, initialUrls, onClose }: ImageBatchFormProps) {
	const vault = useVaultStore((s) => s.vault);
	const addImages = useVaultStore((s) => s.addImages);
	const show = useToastStore((s) => s.show);
	const { t } = useT();

	const [text, setText] = useState((initialUrls ?? []).join('\n'));
	const [category, setCategory] = useState(defaultCategory ?? vault.settings.defaultImageCategory);
	const [tags, setTags] = useState('');
	const [includeDuplicates, setIncludeDuplicates] = useState(false);

	const existingUrls = useMemo(() => new Set(vault.images.map((i) => i.url)), [vault.images]);

	const entries = useMemo<Entry[]>(() => {
		const seen = new Set<string>();
		const result: Entry[] = [];
		for (const raw of text.split(/\r?\n/)) {
			const url = raw.trim();
			if (!url) continue;
			if (!isImageUrl(url)) {
				result.push({ url, name: '', kind: 'invalid', reason: t('invalidImageUrl') });
				continue;
			}
			if (seen.has(url)) {
				result.push({ url, name: extractFileName(url), format: inferFormat(url), kind: 'duplicate', reason: t('batchRepeated') });
				continue;
			}
			seen.add(url);
			if (existingUrls.has(url)) {
				result.push({ url, name: extractFileName(url), format: inferFormat(url), kind: 'duplicate', reason: t('batchExisting') });
				continue;
			}
			result.push({ url, name: extractFileName(url), format: inferFormat(url), kind: 'add' });
		}
		return result;
	}, [text, existingUrls, t]);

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
		addImages(
			toAdd.map((e) => ({
				name: e.name.trim() || e.url,
				url: e.url,
				category,
				format: e.format,
				tags: tagList,
			})),
		);
		show(t('imagesAdded', { n: addCount }));
		onClose();
	}

	return (
		<Modal title={t('batchAddImageTitle')} onClose={onClose} wide>
			<form className='form' onSubmit={submit}>
				<label>
					<span className='field-label'>
						{t('batchUrlsLabel')} <span className='req'>*</span>
					</span>
					<textarea
						rows={8}
						value={text}
						autoFocus
						placeholder={t('batchUrlsPlaceholder')}
						onChange={(e) => setText(e.target.value)}
					/>
				</label>
				<p className='batch-hint'>{t('batchAddHint')}</p>

				<label>
					{t('categoryLabel')}
					<select value={category} onChange={(e) => setCategory(e.target.value)}>
						{vault.imageCategories.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name}
							</option>
						))}
					</select>
				</label>

				<label>
					{t('tagsLabel')}
					<input type='text' value={tags} placeholder={t('tagsPlaceholder')} onChange={(e) => setTags(e.target.value)} />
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
										{e.kind === 'add' && e.name && <span className='batch-item-name'>{e.name}</span>}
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
