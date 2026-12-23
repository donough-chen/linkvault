import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ImageCategory } from '../../models/vault';
import { useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
import { CATEGORY_COLORS } from '../../utils/palette';
import { CATEGORY_ICONS, categoryIcon, nextIcon } from '../../utils/categoryIcons';
import { useT } from '../../i18n';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';

function CategoryRow({ category, count, deletable }: { category: ImageCategory; count: number; deletable: boolean }) {
	const updateCategory = useVaultStore((s) => s.updateCategory);
	const deleteCategory = useVaultStore((s) => s.deleteCategory);
	const others = useVaultStore((s) => s.vault.imageCategories).filter((c) => c.id !== category.id);
	const show = useToastStore((s) => s.show);
	const { t } = useT();

	const [name, setName] = useState(category.name);
	const [pending, setPending] = useState(false);
	const [target, setTarget] = useState('uncategorized');

	function saveName() {
		const n = name.trim();
		if (n && n !== category.name) {
			updateCategory(category.id, { name: n });
			show(t('renamed'));
		} else {
			setName(category.name);
		}
	}

	function cycleColor() {
		const idx = CATEGORY_COLORS.indexOf(category.color as (typeof CATEGORY_COLORS)[number]);
		const next = CATEGORY_COLORS[(idx + 1) % CATEGORY_COLORS.length];
		updateCategory(category.id, { color: next });
	}

	function cycleIcon() {
		updateCategory(category.id, { icon: nextIcon(category.icon) });
	}

	function remove() {
		if (count === 0) {
			deleteCategory(category.id, 'uncategorized');
			show(t('categoryDeleted'));
		} else {
			setTarget(others[0]?.id ?? 'uncategorized');
			setPending(true);
		}
	}

	return (
		<li className='cat-row'>
			<button type='button' className='cat-icon' aria-label={t('changeIcon')} onClick={cycleIcon}>
				{categoryIcon(category.icon)}
			</button>
			<button type='button' className='cat-color' style={{ background: category.color }} aria-label={t('changeColor')} onClick={cycleColor} />
			<input
				type='text'
				value={name}
				aria-label={t('categoryName')}
				onChange={(e) => setName(e.target.value)}
				onBlur={saveName}
				onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
			/>
			<span className='cat-count'>{count}</span>
			{deletable && (
				<button type='button' className='icon-btn danger' aria-label={t('deleteCategory')} onClick={remove}>
					<Trash2 size={16} />
				</button>
			)}

			{pending && (
				<ConfirmDialog
					title={t('deleteCategoryTitle', { name: category.name })}
					onClose={() => setPending(false)}
					message={
						<>
							<p>{t('categoryHasImages', { count })}</p>
							<label className='cat-target'>
								{t('moveTo')}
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
							label: t('moveToSelected'),
							variant: 'primary',
							onClick: () => {
								deleteCategory(category.id, 'reassign', target);
								setPending(false);
								show(t('categoryDeleted'));
							},
						},
						{
							label: t('deleteItemsToo'),
							variant: 'danger',
							onClick: () => {
								deleteCategory(category.id, 'delete');
								setPending(false);
								show(t('categoryDeletedWithItems'));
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
	const { t } = useT();

	const [name, setName] = useState('');
	const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);
	const [icon, setIcon] = useState<string>(CATEGORY_ICONS[0]);

	const counts = useMemo(() => {
		const m: Record<string, number> = {};
		for (const i of vault.images) m[i.category] = (m[i.category] ?? 0) + 1;
		return m;
	}, [vault.images]);

	function add() {
		const n = name.trim();
		if (!n) return;
		addCategory(n, color, icon);
		setName('');
		show(t('categoryAdded'));
	}

	return (
		<Modal title={t('manageCategories')} onClose={onClose}>
			<div className='cat-manager'>
				<div className='cat-add'>
					<input
						type='text'
						value={name}
						placeholder={t('newCategoryName')}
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
								aria-label={t('colorSwatch', { c })}
								aria-pressed={color === c}
								onClick={() => setColor(c)}
							/>
						))}
					</div>
					<div className='swatches'>
						{CATEGORY_ICONS.map((ic) => (
							<button
								key={ic}
								type='button'
								className={`swatch swatch--icon${icon === ic ? ' on' : ''}`}
								aria-label={t('iconSwatch', { ic })}
								aria-pressed={icon === ic}
								onClick={() => setIcon(ic)}
							>
								{categoryIcon(ic)}
							</button>
						))}
					</div>
					<button type='button' className='btn btn--primary' onClick={add}>
						<Plus size={15} /> {t('add')}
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
