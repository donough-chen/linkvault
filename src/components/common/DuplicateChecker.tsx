import { useMemo } from 'react';
import { Trash2 } from 'lucide-react';
import { duplicateCount, findDuplicates } from '../../services/duplicates';
import { useVaultStore } from '../../store/vaultStore';
import { useToastStore } from '../../store/toastStore';
import { Modal } from './Modal';

export function DuplicateChecker({ onClose }: { onClose: () => void }) {
	const vault = useVaultStore((s) => s.vault);
	const deleteImages = useVaultStore((s) => s.deleteImages);
	const deleteFiles = useVaultStore((s) => s.deleteFiles);
	const show = useToastStore((s) => s.show);

	const dup = useMemo(() => findDuplicates(vault), [vault]);
	const total = duplicateCount(dup);

	function removeExtras(kind: 'image' | 'file', ids: string[]) {
		if (kind === 'image') deleteImages(ids);
		else deleteFiles(ids);
		show('已删除多余项，点击撤销', { undo: true });
	}

	function renderGroup(kind: 'image' | 'file', url: string, items: Array<{ id: string; name: string }>, key: string) {
		return (
			<li key={key} className='dup-group'>
				<div className='dup-url' title={url}>
					{url}
				</div>
				<ul className='dup-items'>
					{items.map((item, i) => (
						<li key={item.id} className='dup-item'>
							<span className={`dup-keep${i === 0 ? ' keep' : ''}`}>{i === 0 ? '保留' : '重复'}</span>
							<span className='dup-name' title={item.name}>
								{item.name}
							</span>
						</li>
					))}
				</ul>
				<button type='button' className='btn btn--sm' onClick={() => removeExtras(kind, items.slice(1).map((i) => i.id))}>
					<Trash2 size={14} /> 删除多余项（保留 1 个）
				</button>
			</li>
		);
	}

	return (
		<Modal title='重复链接检测' onClose={onClose} wide>
			<div className='dup'>
				{total === 0 ? (
					<p className='dup-empty'>未发现重复链接。</p>
				) : (
					<>
						<p className='dup-hint'>共 {total} 组重复链接，每组仅保留第一条，其余可一键删除。</p>
						{dup.images.length > 0 && (
							<section>
								<h3 className='dup-section'>图片 · {dup.images.length} 组</h3>
								<ul className='dup-list'>
									{dup.images.map((g, i) => renderGroup('image', g.url, g.items, `img-${i}`))}
								</ul>
							</section>
						)}
						{dup.files.length > 0 && (
							<section>
								<h3 className='dup-section'>文件 · {dup.files.length} 组</h3>
								<ul className='dup-list'>
									{dup.files.map((g, i) => renderGroup('file', g.url, g.items, `file-${i}`))}
								</ul>
							</section>
						)}
					</>
				)}
			</div>
		</Modal>
	);
}
