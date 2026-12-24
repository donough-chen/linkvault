import { useState } from 'react';
import { CheckSquare, Tag, Trash2, X } from 'lucide-react';
import { useT } from '../../i18n';

interface BatchBarProps {
	count: number;
	total: number;
	allSelected: boolean;
	categories: { id: string; name: string }[];
	onToggleAll: () => void;
	onClear: () => void;
	onMove: (category: string) => void;
	onAddTag: (tag: string) => void;
	onFavorite: () => void;
	onDelete: () => void;
}

/** 批量操作浮条：底部固定，展示已选数量与批量动作。 */
export function BatchBar({ count, total, allSelected, categories, onToggleAll, onClear, onMove, onAddTag, onFavorite, onDelete }: BatchBarProps) {
	const { t } = useT();
	const [tag, setTag] = useState('');

	function submitTag() {
		const v = tag.trim();
		if (!v) return;
		onAddTag(v);
		setTag('');
	}

	return (
		<div className='batch-bar' role='toolbar' aria-label={t('batchOps')}>
			<span className='batch-count'>{t('selectedCount', { n: count })}</span>
			<button type='button' className='btn batch-all' onClick={onToggleAll}>
				<CheckSquare size={15} /> {allSelected ? t('unselectAll') : t('selectAll')}
			</button>
			<select
				className='batch-move'
				value=''
				onChange={(e) => {
					const v = e.target.value;
					if (v) onMove(v);
				}}
				aria-label={t('moveToCategory', { total })}
			>
				<option value=''>
					{t('moveToCategory', { total })}…
				</option>
				{categories.map((c) => (
					<option key={c.id} value={c.id}>
						{c.name}
					</option>
				))}
			</select>
			<div className='batch-tag'>
				<input
					type='text'
					value={tag}
					placeholder={t('addTag')}
					aria-label={t('addTag')}
					onChange={(e) => setTag(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === 'Enter') submitTag();
					}}
				/>
				<button type='button' className='btn' onClick={submitTag}>
					<Tag size={14} /> {t('add')}
				</button>
			</div>
			<button type='button' className='btn batch-fav' onClick={onFavorite}>
				{t('favorite')}
			</button>
			<button type='button' className='btn btn--danger batch-del' onClick={onDelete}>
				<Trash2 size={15} /> {t('del')}
			</button>
			<button type='button' className='btn btn--ghost batch-clear' onClick={onClear}>
				<X size={15} /> {t('cancel')}
			</button>
		</div>
	);
}
