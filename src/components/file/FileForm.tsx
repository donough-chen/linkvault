import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { FileItem } from '../../models/vault';
import { defaultOpenMode, extractFileName, formatForCategory, inferFileCategory, inferFormat } from '../../services/metadata';
import { toRawGithubUrl } from '../../utils/github';
import { selectDuplicateFileUrl, useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
import { useT } from '../../i18n';
import { Modal } from '../common/Modal';

interface FileFormProps {
	mode: 'add' | 'edit';
	item?: FileItem;
	defaultCategory?: string;
	initialUrl?: string;
	onClose: () => void;
}

function isHttpUrl(value: string): boolean {
	return /^https?:\/\//i.test(value);
}

export function FileForm({ mode, item, defaultCategory, initialUrl, onClose }: FileFormProps) {
	const vault = useVaultStore((s) => s.vault);
	const addFile = useVaultStore((s) => s.addFile);
	const updateFile = useVaultStore((s) => s.updateFile);
	const show = useToastStore((s) => s.show);
	const { t } = useT();

	const [url, setUrl] = useState(item?.url ?? initialUrl ?? '');
	const [name, setName] = useState(item?.name ?? '');
	const [category, setCategory] = useState(item?.category ?? defaultCategory ?? '');
	const [format, setFormat] = useState(item?.format ?? '');
	const [size, setSize] = useState<number | null>(item?.size ?? null);
	const [openMode, setOpenMode] = useState<'external' | 'preview'>(item?.openMode ?? 'preview');
	const [tags, setTags] = useState(item?.tags?.join(' ') ?? '');
	const [note, setNote] = useState(item?.note ?? '');
	const [error, setError] = useState('');
	const [duplicate, setDuplicate] = useState<string | null>(null);

	const nameTouched = useRef(mode === 'edit');
	const categoryTouched = useRef(mode === 'edit' || !!defaultCategory);
	const openModeTouched = useRef(false);

	useEffect(() => {
		setDuplicate(null);
		const trimmed = url.trim();
		if (!/^https?:\/\//i.test(trimmed)) return;
		const ext = inferFormat(trimmed);
		if (ext) setFormat(ext);
		if (!nameTouched.current) setName(extractFileName(trimmed));
		if (!categoryTouched.current) {
			const cat = inferFileCategory(trimmed);
			if (cat) {
				setCategory(cat);
				if (!openModeTouched.current) setOpenMode(defaultOpenMode(cat));
			}
		}
	}, [url]);

	function save(force = false) {
		const trimmed = url.trim();
		if (!isHttpUrl(trimmed)) {
			setError(t('invalidUrl'));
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

		const dup = selectDuplicateFileUrl(trimmed);
		if (dup && (mode === 'add' || dup.id !== item?.id) && !force) {
			setDuplicate(dup.name);
			return;
		}

		const input = {
			name: name.trim(),
			url: trimmed,
			category,
			format: formatForCategory(category, format || inferFormat(trimmed)),
			size,
			openMode,
			tags: tags.split(/[\s,，]+/).filter(Boolean),
			note: note.trim(),
		};

		if (mode === 'add') addFile(input);
		else if (item) updateFile(item.id, input);
		show(mode === 'add' ? t('fileAdded') : t('saved'));
		onClose();
	}

	function onSubmit(e: FormEvent) {
		e.preventDefault();
		save();
	}

	return (
		<Modal title={mode === 'add' ? t('addFileTitle') : t('editFileTitle')} onClose={onClose}>
			<form className='form' onSubmit={onSubmit}>
				<label>
					<span className='field-label'>
						{t('fileUrl')} <span className='req'>*</span>
					</span>
					<div className={`input-wrap${url ? ' input-wrap--clear' : ''}`}>
						<input type='url' value={url} placeholder='https://…' autoFocus onChange={(e) => setUrl(e.target.value)} />
						{url && (
							<button type='button' className='input-clear' aria-label={t('clear')} onClick={() => setUrl('')}>
								<X size={14} />
							</button>
						)}
					</div>
				</label>

				{toRawGithubUrl(url.trim()) && (
					<p className='form-warn'>
						{t('githubConvertHint')}
						<button type='button' className='btn btn--ghost' onClick={() => setUrl(toRawGithubUrl(url.trim())!)}>
							{t('convertRaw')}
						</button>
					</p>
				)}

				<label>
					<span className='field-label'>
						{t('nameLabel')} <span className='req'>*</span>
					</span>
					<div className={`input-wrap${name ? ' input-wrap--clear' : ''}`}>
						<input
							type='text'
							value={name}
							placeholder={t('fileNamePlaceholder')}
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
					<select
						value={category}
						onChange={(e) => {
							setCategory(e.target.value);
							categoryTouched.current = true;
							if (!openModeTouched.current) setOpenMode(defaultOpenMode(e.target.value));
						}}
					>
						<option value='' disabled>
							{t('categoryRequired')}
						</option>
						{vault.fileCategories.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name}
							</option>
						))}
					</select>
				</label>

				<label>
					{t('openModeLabel')}
					<select
						value={openMode}
						onChange={(e) => {
							setOpenMode(e.target.value as 'external' | 'preview');
							openModeTouched.current = true;
						}}
					>
						<option value='preview'>{t('previewInApp')}</option>
						<option value='external'>{t('openModeExternal')}</option>
					</select>
				</label>

				<label>
					{t('sizeLabel')}
					<input
						type='number'
						min='0'
						value={size == null ? '' : +(size / 1024).toFixed(1)}
						placeholder={t('optional')}
						onChange={(e) => setSize(e.target.value === '' ? null : Math.round(Number(e.target.value) * 1024))}
					/>
				</label>

				<label>
					{t('tagsLabel')}
					<input type='text' value={tags} placeholder={t('fileTagsPlaceholder')} onChange={(e) => setTags(e.target.value)} />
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
