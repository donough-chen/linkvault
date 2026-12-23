import type { CSSProperties } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { categoryIcon } from '../../utils/categoryIcons';
import { useT } from '../../i18n';

interface ChipCategory {
	id: string;
	name: string;
	color?: string;
	icon?: string;
}

interface CategoryChipsProps {
	categories: ChipCategory[];
	counts: Record<string, number>;
	total: number;
	favoriteCount: number;
	active: string;
	onSelect: (id: string) => void;
	onManage?: () => void;
}

export function CategoryChips({ categories, counts, total, favoriteCount, active, onSelect, onManage }: CategoryChipsProps) {
	const { t } = useT();
	const chip = (id: string, label: string, count: number, color?: string, icon?: string) => (
		<button
			key={id}
			type='button'
			className='chip'
			aria-pressed={active === id}
			onClick={() => onSelect(id)}
			style={color ? ({ '--cat': color } as CSSProperties) : undefined}
		>
			{icon ? (
				<span className='chip-icon'>{categoryIcon(icon, 13)}</span>
			) : color ? (
				<i className='chip-dot' style={{ background: color }} />
			) : null}
			{label}
			<span className='chip-count'>{count}</span>
		</button>
	);

	return (
		<div className='chips' aria-label={t('categoryFilter')}>
			{chip('', t('all'), total)}
			{chip('favorites', t('favoritesFilter'), favoriteCount)}
			{categories.map((c) => chip(c.id, c.name, counts[c.id] ?? 0, c.color, c.icon))}
			{onManage && (
				<button type='button' className='chip chip--manage' onClick={onManage}>
					<SlidersHorizontal size={14} /> {t('manage')}
				</button>
			)}
		</div>
	);
}
