import type { CSSProperties } from 'react';
import { SlidersHorizontal } from 'lucide-react';

interface ChipCategory {
	id: string;
	name: string;
	color?: string;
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
	const chip = (id: string, label: string, count: number, color?: string) => (
		<button
			key={id}
			type='button'
			className='chip'
			aria-pressed={active === id}
			onClick={() => onSelect(id)}
			style={color ? ({ '--cat': color } as CSSProperties) : undefined}
		>
			{color && <i className='chip-dot' style={{ background: color }} />}
			{label}
			<span className='chip-count'>{count}</span>
		</button>
	);

	return (
		<div className='chips' aria-label='分类筛选'>
			{chip('', '全部', total)}
			{chip('favorites', '收藏', favoriteCount)}
			{categories.map((c) => chip(c.id, c.name, counts[c.id] ?? 0, c.color))}
			{onManage && (
				<button type='button' className='chip chip--manage' onClick={onManage}>
					<SlidersHorizontal size={14} /> 管理
				</button>
			)}
		</div>
	);
}
