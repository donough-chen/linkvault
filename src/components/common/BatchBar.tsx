import { useState } from 'react';
import { CheckSquare, Tag, Trash2, X } from 'lucide-react';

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
	const [tag, setTag] = useState('');

	function submitTag() {
		const t = tag.trim();
		if (!t) return;
		onAddTag(t);
		setTag('');
	}

	return (
		<div className='batch-bar' role='toolbar' aria-label='批量操作'>
			<span className='batch-count'>已选 {count} 项</span>
			<button type='button' className='btn' onClick={onToggleAll}>
				<CheckSquare size={15} /> {allSelected ? '取消全选' : '全选'}
			</button>
			<select
				value=''
				onChange={(e) => {
					const v = e.target.value;
					if (v) onMove(v);
				}}
				aria-label='移动到分类'
			>
				<option value=''>
					移动到分类（{total}）…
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
					placeholder='添加标签'
					aria-label='添加标签'
					onChange={(e) => setTag(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === 'Enter') submitTag();
					}}
				/>
				<button type='button' className='btn' onClick={submitTag}>
					<Tag size={14} /> 添加
				</button>
			</div>
			<button type='button' className='btn' onClick={onFavorite}>
				收藏
			</button>
			<button type='button' className='btn btn--danger' onClick={onDelete}>
				<Trash2 size={15} /> 删除
			</button>
			<button type='button' className='btn btn--ghost' onClick={onClear}>
				<X size={15} /> 取消
			</button>
		</div>
	);
}
