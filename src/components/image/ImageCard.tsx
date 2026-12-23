import { useState } from 'react';
import { Copy, Heart, Pencil, Trash2 } from 'lucide-react';
import type { ImageCategory, ImageItem } from '../../models/vault';
import { copyText } from '../../utils/clipboard';
import { imageMetaLine } from '../../utils/format';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface ImageCardProps {
	item: ImageItem;
	category?: ImageCategory;
	onEdit: (id: string) => void;
}

export function ImageCard({ item, category, onEdit }: ImageCardProps) {
	const [failed, setFailed] = useState(false);
	const [loaded, setLoaded] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const show = useToastStore((s) => s.show);
	const deleteImage = useVaultStore((s) => s.deleteImage);
	const toggleFavorite = useVaultStore((s) => s.toggleFavorite);
	const meta = imageMetaLine(item);

	async function copy() {
		const ok = await copyText(item.url);
		show(ok ? '已复制链接' : '复制失败，请手动复制');
	}

	return (
		<article className='card'>
			<div className='card-media'>
				{failed ? (
					<div className='card-fallback'>
						<span>链接可能已失效</span>
						<button type='button' className='btn btn--ghost' onClick={() => setFailed(false)}>
							重试
						</button>
					</div>
				) : (
					<>
						<a href={item.url} target='_blank' rel='noopener noreferrer' title='在新窗口打开原图'>
							<img
								src={item.url}
								alt={item.name}
								loading='lazy'
								decoding='async'
								onLoad={() => setLoaded(true)}
								onError={() => setFailed(true)}
							/>
						</a>
						{!loaded && <div className='skeleton card-media-skeleton' aria-hidden />}
					</>
				)}
				<button
					type='button'
					className={`fav${item.favorite ? ' on' : ''}`}
					aria-label={item.favorite ? '取消收藏' : '收藏'}
					onClick={() => toggleFavorite(item.id)}
				>
					<Heart size={16} fill={item.favorite ? 'currentColor' : 'none'} />
				</button>
			</div>
			<div className='card-body'>
				<strong title={item.name}>{item.name}</strong>
				{meta && <small>{meta}</small>}
				<div className='card-actions'>
					<button type='button' onClick={copy}>
						<Copy size={15} /> 复制
					</button>
					<button type='button' onClick={() => onEdit(item.id)}>
						<Pencil size={15} /> 编辑
					</button>
					<button type='button' className='danger' onClick={() => setConfirming(true)}>
						<Trash2 size={15} /> 删除
					</button>
				</div>
			</div>
			{confirming && (
				<ConfirmDialog
					title='删除图片'
					message={
						<>
							确定删除「{item.name}」？删除后 3 秒内可撤销。
						</>
					}
					onClose={() => setConfirming(false)}
					actions={[
						{
							label: '删除',
							variant: 'danger',
							onClick: () => {
								setConfirming(false);
								deleteImage(item.id);
								show('已删除，点击撤销', { undo: true });
							},
						},
					]}
				/>
			)}
		</article>
	);
}
