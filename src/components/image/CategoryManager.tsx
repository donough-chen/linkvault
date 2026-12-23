import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ImageCategory } from '../../models/vault';
import { useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
import { CATEGORY_COLORS } from '../../utils/palette';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';

function CategoryRow({ category, count, deletable }: { category: ImageCategory; count: number; deletable: boolean }) {
	const updateCategory = useVaultStore((s) => s.updateCategory);
	const deleteCategory = useVaultStore((s) => s.deleteCategory);
	const others = useVaultStore((s) => s.vault.imageCategories).filter((c) => c.id !== category.id);
	const show = useToastStore((s) => s.show);

	const [name, setName] = useState(category.name);
	const [pending, setPending] = useState(false);
	const [target, setTarget] = useState('uncategorized');

	function saveName() {
		const n = name.trim();
		if (n && n !== category.name) {
			updateCategory(category.id, { name: n });
			show('已重命名');
		} else {
			setName(category.name);
		}
	}

	function cycleColor() {
		const idx = CATEGORY_COLORS.indexOf(category.color as (typeof CATEGORY_COLORS)[number]);
		const next = CATEGORY_COLORS[(idx + 1) % CATEGORY_COLORS.length];
		updateCategory(category.id, { color: next });
	}

	function remove() {
		if (count === 0) {
			deleteCategory(category.id, 'uncategorized');
			show('已删除分类');
		} else {
			setTarget(others[0]?.id ?? 'uncategorized');
			setPending(true);
		}
	}

	return (
		<li className='cat-row'>
			<button type='button' className='cat-color' style={{ background: category.color }} aria-label='换色' onClick={cycleColor} />
			<input
				type='text'
				value={name}
				aria-label='分类名称'
				onChange={(e) => setName(e.target.value)}
				onBlur={saveName}
				onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
			/>
			<span className='cat-count'>{count}</span>
			{deletable && (
				<button type='button' className='icon-btn danger' aria-label='删除分类' onClick={remove}>
					<Trash2 size={16} />
				</button>
			)}

			{pending && (
				<ConfirmDialog
					title={`删除分类「${category.name}」`}
					onClose={() => setPending(false)}
					message={
						<>
							<p>该分类下有 {count} 张图片，请选择处理方式：</p>
							<label className='cat-target'>
								转移到
								<select value={target} onChange={(e) => setTarget(e.target.value)}>
									{others.map((c) => (
										<option key={c.id} value={c.id}>
											{c.name}
										</option>
									))}
								</select>
							</label>
						</>
					}
					actions={[
						{
							label: '转移到所选分类',
							variant: 'primary',
							onClick: () => {
								deleteCategory(category.id, 'reassign', target);
								setPending(false);
								show('已删除分类');
							},
						},
						{
							label: '一并删除条目',
							variant: 'danger',
							onClick: () => {
								deleteCategory(category.id, 'delete');
								setPending(false);
								show('已删除分类及条目');
							},
						},
					]}
				/>
			)}
		</li>
	);
}

export function CategoryManager({ onClose }: { onClose: () => void }) {
	const vault = useVaultStore((s) => s.vault);
	const addCategory = useVaultStore((s) => s.addCategory);
	const show = useToastStore((s) => s.show);

	const [name, setName] = useState('');
	const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);

	const counts = useMemo(() => {
		const m: Record<string, number> = {};
		for (const i of vault.images) m[i.category] = (m[i.category] ?? 0) + 1;
		return m;
	}, [vault.images]);

	function add() {
		const n = name.trim();
		if (!n) return;
		addCategory(n, color);
		setName('');
		show('已添加分类');
	}

	return (
		<Modal title='管理分类' onClose={onClose}>
			<div className='cat-manager'>
				<div className='cat-add'>
					<input
						type='text'
						value={name}
						placeholder='新分类名称'
						onChange={(e) => setName(e.target.value)}
						onKeyDown={(e) => e.key === 'Enter' && add()}
					/>
					<div className='swatches'>
						{CATEGORY_COLORS.map((c) => (
							<button
								key={c}
								type='button'
								className='swatch'
								style={{ background: c }}
								aria-label={`颜色 ${c}`}
								aria-pressed={color === c}
								onClick={() => setColor(c)}
							/>
						))}
					</div>
					<button type='button' className='btn btn--primary' onClick={add}>
						<Plus size={15} /> 添加
					</button>
				</div>
				<ul className='cat-list'>
					{vault.imageCategories.map((c) => (
						<CategoryRow key={c.id} category={c} count={counts[c.id] ?? 0} deletable={c.id !== 'uncategorized'} />
					))}
				</ul>
			</div>
		</Modal>
	);
}
