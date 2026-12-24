import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import type { ImageItem } from '../../models/vault';
import { extractFileName, inferFormat, probeContentLength, probeImageSize } from '../../services/metadata';
import { selectDuplicateUrl, useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
import { useT } from '../../i18n';
import { Modal } from '../common/Modal';

interface ImageFormProps {
	mode: 'add' | 'edit';
	item?: ImageItem;
	defaultCategory?: string;
	initialUrl?: string;
	onClose: () => void;
}

function isImageUrl(value: string): boolean {
	return /^https?:\/\//i.test(value) || /^data:image\//i.test(value);
}

export function ImageForm({ mode, item, defaultCategory, initialUrl, onClose }: ImageFormProps) {
	const vault = useVaultStore((s) => s.vault);
	const addImage = useVaultStore((s) => s.addImage);
	const updateImage = useVaultStore((s) => s.updateImage);
	const show = useToastStore((s) => s.show);
	const { t } = useT();

	const [url, setUrl] = useState(item?.url ?? initialUrl ?? '');
	const [name, setName] = useState(item?.name ?? '');
	const [category, setCategory] = useState(item?.category ?? defaultCategory ?? vault.settings.defaultImageCategory);
	const [format, setFormat] = useState(item?.format ?? '');
	const [width, setWidth] = useState<number | null>(item?.width ?? null);
	const [height, setHeight] = useState<number | null>(item?.height ?? null);
	const [size, setSize] = useState<number | null>(item?.size ?? null);
	const [tags, setTags] = useState(item?.tags?.join(' ') ?? '');
	const [note, setNote] = useState(item?.note ?? '');
	const [error, setError] = useState('');
	const [duplicate, setDuplicate] = useState<string | null>(null);
	const [thumbFailed, setThumbFailed] = useState(false);
	const nameTouched = useRef(mode === 'edit');

	useEffect(() => {
		setDuplicate(null);
		setThumbFailed(false);
		const trimmed = url.trim();
		if (!/^https?:\/\//i.test(trimmed)) return;
		setFormat(inferFormat(trimmed) ?? '');
		if (!nameTouched.current) setName(extractFileName(trimmed));

		const timer = setTimeout(async () => {
			const dims = await probeImageSize(trimmed);
			if (dims) {
				setWidth(dims.width);
				setHeight(dims.height);
			}
			const len = await probeContentLength(trimmed);
			if (len != null) setSize(len);
		}, 400);
		return () => clearTimeout(timer);
	}, [url]);

	function save(force = false) {
		const trimmed = url.trim();
		if (!isImageUrl(trimmed)) {
			setError(t('invalidImageUrl'));
			return;
		}
		if (!name.trim()) {
			setError(t('nameRequired'));
			return;
		}
		if (!category) {
			setError(t('categoryRequired'));
			return;
		}

		const dup = selectDuplicateUrl(trimmed);
		if (dup && (mode === 'add' || dup.id !== item?.id) && !force) {
			setDuplicate(dup.name);
			return;
		}

		const input = {
			name: name.trim(),
			url: trimmed,
			category,
			format: format || inferFormat(trimmed),
			size,
			width,
			height,
			tags: tags.split(/[\s,，]+/).filter(Boolean),
			note: note.trim(),
		};

		if (mode === 'add') addImage(input);
		else if (item) updateImage(item.id, input);
		show(mode === 'add' ? t('imageAdded') : t('saved'));
		onClose();
	}

	function onSubmit(e: FormEvent) {
		e.preventDefault();
		save();
	}

	return (
		<Modal title={mode === 'add' ? t('addImageTitle') : t('editImageTitle')} onClose={onClose}>
			<form className='form' onSubmit={onSubmit}>
				<label>
					<span className='field-label'>
						{t('imageUrl')} <span className='req'>*</span>
					</span>
					<div className={`input-wrap input-wrap--thumb${url ? ' input-wrap--clear' : ''}`}>
						<span className='input-thumb'>
							{isImageUrl(url.trim()) && !thumbFailed ? (
								<img src={url.trim()} alt='' onError={() => setThumbFailed(true)} />
							) : (
								<ImageIcon size={16} />
							)}
						</span>
						<input type='url' value={url} placeholder='https://…' autoFocus onChange={(e) => setUrl(e.target.value)} />
						{url && (
							<button type='button' className='input-clear' aria-label={t('clear')} onClick={() => setUrl('')}>
								<X size={14} />
							</button>
						)}
					</div>
				</label>

				<label>
					<span className='field-label'>
						{t('nameLabel')} <span className='req'>*</span>
					</span>
					<div className={`input-wrap${name ? ' input-wrap--clear' : ''}`}>
						<input
							type='text'
							value={name}
							placeholder={t('imageNamePlaceholder')}
							onChange={(e) => {
								nameTouched.current = true;
								setName(e.target.value);
							}}
						/>
						{name && (
							<button type='button' className='input-clear' aria-label={t('clear')} onClick={() => setName('')}>
								<X size={14} />
							</button>
						)}
					</div>
				</label>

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

				<div className='form-row'>
					<label>
						{t('widthLabel')}
						<input
							type='number'
							min='0'
							value={width ?? ''}
							placeholder={t('autoProbe')}
							onChange={(e) => setWidth(e.target.value === '' ? null : Number(e.target.value))}
						/>
					</label>
					<label>
						{t('heightLabel')}
						<input
							type='number'
							min='0'
							value={height ?? ''}
							placeholder={t('autoProbe')}
							onChange={(e) => setHeight(e.target.value === '' ? null : Number(e.target.value))}
						/>
					</label>
				</div>

				<label>
					{t('sizeLabel')}
					<input
						type='number'
						min='0'
						step='0.1'
						value={size == null ? '' : +(size / 1024).toFixed(1)}
						placeholder={t('autoFetch')}
						onChange={(e) => setSize(e.target.value === '' ? null : Math.round(Number(e.target.value) * 1024))}
					/>
				</label>

				<label>
					{t('tagsLabel')}
					<input type='text' value={tags} placeholder={t('tagsPlaceholder')} onChange={(e) => setTags(e.target.value)} />
				</label>

				<label>
					{t('noteLabel')}
					<textarea rows={3} value={note} placeholder={t('notePlaceholder')} onChange={(e) => setNote(e.target.value)} />
				</label>

				{duplicate && (
					<p className='form-warn'>
						{t('duplicateExists', { name: duplicate })}
						<button type='button' className='btn btn--ghost' onClick={() => save(true)}>
							{t('addAnyway')}
						</button>
					</p>
				)}
				{error && !duplicate && (
					<p className='form-warn' role='alert'>
						{error}
					</p>
				)}

				<footer className='confirm-actions'>
					<button type='submit' className='btn btn--primary'>
						{mode === 'add' ? t('add') : t('save')}
					</button>
					<button type='button' className='btn btn--ghost' onClick={onClose}>
						{t('cancel')}
					</button>
				</footer>
			</form>
		</Modal>
	);
}
