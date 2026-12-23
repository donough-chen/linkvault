import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ImageItem } from '../../models/vault';
import { extractFileName, inferFormat, probeContentLength, probeImageSize } from '../../services/metadata';
import { selectDuplicateUrl, useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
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
	const nameTouched = useRef(mode === 'edit');

	useEffect(() => {
		setDuplicate(null);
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
			setError('请输入有效的 HTTP(S) 图片链接，或 data:image 链接');
			return;
		}
		if (!name.trim()) {
			setError('请填写名称');
			return;
		}
		if (!category) {
			setError('请选择分类');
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
		show(mode === 'add' ? '已添加图片' : '已保存修改');
		onClose();
	}

	function onSubmit(e: FormEvent) {
		e.preventDefault();
		save();
	}

	return (
		<Modal title={mode === 'add' ? '添加图片' : '编辑图片'} onClose={onClose}>
			<form className='form' onSubmit={onSubmit}>
				<label>
					图片链接 <span className='req'>*</span>
					<input type='url' value={url} placeholder='https://…' autoFocus onChange={(e) => setUrl(e.target.value)} />
				</label>

				<label>
					名称 <span className='req'>*</span>
					<input
						type='text'
						value={name}
						placeholder='图片名称'
						onChange={(e) => {
							nameTouched.current = true;
							setName(e.target.value);
						}}
					/>
				</label>

				<label>
					分类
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
						宽度 (px)
						<input
							type='number'
							min='0'
							value={width ?? ''}
							placeholder='自动探测'
							onChange={(e) => setWidth(e.target.value === '' ? null : Number(e.target.value))}
						/>
					</label>
					<label>
						高度 (px)
						<input
							type='number'
							min='0'
							value={height ?? ''}
							placeholder='自动探测'
							onChange={(e) => setHeight(e.target.value === '' ? null : Number(e.target.value))}
						/>
					</label>
				</div>

				<label>
					体积 (KB)
					<input
						type='number'
						min='0'
						value={size == null ? '' : +(size / 1024).toFixed(1)}
						placeholder='自动获取'
						onChange={(e) => setSize(e.target.value === '' ? null : Math.round(Number(e.target.value) * 1024))}
					/>
				</label>

				<label>
					标签（空格或逗号分隔）
					<input type='text' value={tags} placeholder='如：官网 首屏' onChange={(e) => setTags(e.target.value)} />
				</label>

				<label>
					备注
					<textarea rows={3} value={note} placeholder='补充说明…' onChange={(e) => setNote(e.target.value)} />
				</label>

				{duplicate && (
					<p className='form-warn'>
						已存在相同链接「{duplicate}」。
						<button type='button' className='btn btn--ghost' onClick={() => save(true)}>
							仍然添加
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
						{mode === 'add' ? '添加' : '保存'}
					</button>
					<button type='button' className='btn btn--ghost' onClick={onClose}>
						取消
					</button>
				</footer>
			</form>
		</Modal>
	);
}
