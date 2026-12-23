import { useState, type MouseEvent as ReactMouseEvent } from 'react';
import { Copy, ExternalLink, Heart, Link2, Pencil, Trash2 } from 'lucide-react';
import type { ImageCategory, ImageItem } from '../../models/vault';
import { copyText } from '../../utils/clipboard';
import { imageHtml, imageMarkdown, imageMetaLine } from '../../utils/format';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ContextMenu } from '../common/ContextMenu';

interface ImageCardProps {
	item: ImageItem;
	category?: ImageCategory;
	onEdit: (id: string) => void;
	onOpen: () => void;
}

export function ImageCard({ item, category, onEdit, onOpen }: ImageCardProps) {
	const [failed, setFailed] = useState(false);
	const [loaded, setLoaded] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
	const show = useToastStore((s) => s.show);
	const deleteImage = useVaultStore((s) => s.deleteImage);
	const toggleFavorite = useVaultStore((s) => s.toggleFavorite);
	const meta = imageMetaLine(item);

	async function copy() {
		const ok = await copyText(item.url);
		show(ok ? '已复制链接' : '复制失败，请手动复制');
	}

	async function copyMd() {
		const ok = await copyText(imageMarkdown(item));
		show(ok ? '已复制 Markdown' : '复制失败，请手动复制');
	}

	async function copyHtml() {
		const ok = await copyText(imageHtml(item));
		show(ok ? '已复制 HTML' : '复制失败，请手动复制');
	}

	function openMenu(e: ReactMouseEvent) {
		e.preventDefault();
		setMenu({ x: e.clientX, y: e.clientY });
	}

	return (
		<article className='card' onContextMenu={openMenu}>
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
						<button type='button' className='card-media-open' aria-label='查看大图' onClick={onOpen}>
							<img
								src={item.url}
								alt={item.name}
								loading='lazy'
								decoding='async'
								onLoad={() => setLoaded(true)}
								onError={() => setFailed(true)}
							/>
						</button>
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

			{menu && (
				<ContextMenu
					x={menu.x}
					y={menu.y}
					onClose={() => setMenu(null)}
					items={[
						{ label: '复制链接', icon: <Link2 size={15} />, onClick: () => void copy() },
						{ label: '复制 Markdown', icon: <Copy size={15} />, onClick: () => void copyMd() },
						{ label: '复制 HTML', icon: <Copy size={15} />, onClick: () => void copyHtml() },
						{ label: '在新窗口打开', icon: <ExternalLink size={15} />, onClick: () => window.open(item.url, '_blank', 'noopener,noreferrer') },
						{ label: '编辑', icon: <Pencil size={15} />, onClick: () => onEdit(item.id) },
						{ label: '删除', icon: <Trash2 size={15} />, danger: true, onClick: () => setConfirming(true) },
					]}
				/>
			)}

			{confirming && (
				<ConfirmDialog
					title='删除图片'
					message={<>确定删除「{item.name}」？删除后 3 秒内可撤销。</>}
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
