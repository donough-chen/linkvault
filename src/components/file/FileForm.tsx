import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { FileItem } from '../../models/vault';
import { defaultOpenMode, extractFileName, inferFileCategory, inferFormat } from '../../services/metadata';
import { toRawGithubUrl } from '../../utils/github';
import { selectDuplicateFileUrl, useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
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
	const categoryTouched = useRef(mode === 'edit');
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
			setError('请输入有效的 HTTP(S) 链接');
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

		const dup = selectDuplicateFileUrl(trimmed);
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
			openMode,
			tags: tags.split(/[\s,，]+/).filter(Boolean),
			note: note.trim(),
		};

		if (mode === 'add') addFile(input);
		else if (item) updateFile(item.id, input);
		show(mode === 'add' ? '已添加文件' : '已保存修改');
		onClose();
	}

	function onSubmit(e: FormEvent) {
		e.preventDefault();
		save();
	}

	return (
		<Modal title={mode === 'add' ? '添加文件' : '编辑文件'} onClose={onClose}>
			<form className='form' onSubmit={onSubmit}>
				<label>
					文件链接 <span className='req'>*</span>
					<input type='url' value={url} placeholder='https://…' autoFocus onChange={(e) => setUrl(e.target.value)} />
				</label>

				{toRawGithubUrl(url.trim()) && (
					<p className='form-warn'>
						检测到 GitHub 网页链接，站内预览需使用 raw 链接。
						<button type='button' className='btn btn--ghost' onClick={() => setUrl(toRawGithubUrl(url.trim())!)}>
							转换为 raw 链接
						</button>
					</p>
				)}

				<label>
					名称 <span className='req'>*</span>
					<input
						type='text'
						value={name}
						placeholder='文件名称'
						onChange={(e) => {
							nameTouched.current = true;
							setName(e.target.value);
						}}
					/>
				</label>

				<label>
					分类
					<select
						value={category}
						onChange={(e) => {
							setCategory(e.target.value);
							categoryTouched.current = true;
							if (!openModeTouched.current) setOpenMode(defaultOpenMode(e.target.value));
						}}
					>
						<option value='' disabled>
							请选择分类
						</option>
						{vault.fileCategories.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name}
							</option>
						))}
					</select>
				</label>

				<label>
					打开方式
					<select
						value={openMode}
						onChange={(e) => {
							setOpenMode(e.target.value as 'external' | 'preview');
							openModeTouched.current = true;
						}}
					>
						<option value='preview'>站内弹窗预览</option>
						<option value='external'>新窗口打开</option>
					</select>
				</label>

				<label>
					体积 (KB)
					<input
						type='number'
						min='0'
						value={size == null ? '' : +(size / 1024).toFixed(1)}
						placeholder='可选'
						onChange={(e) => setSize(e.target.value === '' ? null : Math.round(Number(e.target.value) * 1024))}
					/>
				</label>

				<label>
					标签（空格或逗号分隔）
					<input type='text' value={tags} placeholder='如：工具 文档' onChange={(e) => setTags(e.target.value)} />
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
