import { useState, type DragEvent as ReactDragEvent, type MouseEvent as ReactMouseEvent, type SyntheticEvent as ReactSyntheticEvent } from 'react';
import { Check, Copy, ExternalLink, Heart, Link2, Pencil, QrCode, Trash2 } from 'lucide-react';
import type { ImageCategory, ImageItem } from '../../models/vault';
import { inferFormat } from '../../services/metadata';
import { copyText } from '../../utils/clipboard';
import { imageHtml, imageMarkdown, imageMetaLine } from '../../utils/format';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ContextMenu } from '../common/ContextMenu';
import { QrCodeModal } from '../common/QrCodeModal';

interface ImageCardProps {
	item: ImageItem;
	category?: ImageCategory;
	onEdit: (id: string) => void;
	onOpen: () => void;
	selecting?: boolean;
	selected?: boolean;
	onToggleSelect?: () => void;
	draggable?: boolean;
	dragging?: boolean;
	dragOver?: boolean;
	onDragStart?: () => void;
	onDragOver?: (e: ReactDragEvent) => void;
	onDrop?: () => void;
	onDragEnd?: () => void;
}

export function ImageCard({
	item,
	category,
	onEdit,
	onOpen,
	selecting,
	selected,
	onToggleSelect,
	draggable,
	dragging,
	dragOver,
	onDragStart,
	onDragOver,
	onDrop,
	onDragEnd,
}: ImageCardProps) {
	const [failed, setFailed] = useState(false);
	const [loaded, setLoaded] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const [showQr, setShowQr] = useState(false);
	const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
	const show = useToastStore((s) => s.show);
	const deleteImage = useVaultStore((s) => s.deleteImage);
	const toggleFavorite = useVaultStore((s) => s.toggleFavorite);
	const fillImageMeta = useVaultStore((s) => s.fillImageMeta);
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

	// 图片加载成功后，若条目缺尺寸/格式则静默回填（自动探测，减少手工）。
	function handleLoad(e: ReactSyntheticEvent<HTMLImageElement>) {
		setLoaded(true);
		const el = e.currentTarget;
		const patch: { width?: number; height?: number; format?: string } = {};
		if (item.width == null && el.naturalWidth > 0) patch.width = el.naturalWidth;
		if (item.height == null && el.naturalHeight > 0) patch.height = el.naturalHeight;
		if (!item.format) {
			const fmt = inferFormat(item.url);
			if (fmt) patch.format = fmt;
		}
		if (patch.width != null || patch.height != null || patch.format) fillImageMeta(item.id, patch);
	}

	const imgEl = (
		<img
			src={item.url}
			alt={item.name}
			loading='lazy'
			decoding='async'
			draggable={false}
			onLoad={handleLoad}
			onError={() => setFailed(true)}
		/>
	);

	return (
		<article
			className={`card${selecting ? ' card--selecting' : ''}${selected ? ' card--selected' : ''}${dragging ? ' card--dragging' : ''}${dragOver ? ' card--dragover' : ''}`}
			draggable={draggable}
			onDragStart={onDragStart}
			onDragOver={onDragOver}
			onDrop={onDrop}
			onDragEnd={onDragEnd}
			onContextMenu={selecting ? undefined : openMenu}
			onClick={selecting ? onToggleSelect : undefined}
		>
			<div className='card-media'>
				{selecting && (
					<span className={`select-dot${selected ? ' on' : ''}`} aria-hidden>
						{selected && <Check size={14} />}
					</span>
				)}
				{failed ? (
					<div className='card-fallback'>
						<span>链接可能已失效</span>
						{!selecting && (
							<button type='button' className='btn btn--ghost' onClick={() => setFailed(false)}>
								重试
							</button>
						)}
					</div>
				) : selecting ? (
					<>
						{imgEl}
						{!loaded && <div className='skeleton card-media-skeleton' aria-hidden />}
					</>
				) : (
					<>
						<button type='button' className='card-media-open' aria-label='查看大图' onClick={onOpen}>
							{imgEl}
						</button>
						{!loaded && <div className='skeleton card-media-skeleton' aria-hidden />}
					</>
				)}
				{!selecting && (
					<button
						type='button'
						className={`fav${item.favorite ? ' on' : ''}`}
						aria-label={item.favorite ? '取消收藏' : '收藏'}
						onClick={() => toggleFavorite(item.id)}
					>
						<Heart size={16} fill={item.favorite ? 'currentColor' : 'none'} />
					</button>
				)}
			</div>
			<div className='card-body'>
				<strong title={item.name}>{item.name}</strong>
				{meta && <small>{meta}</small>}
				{!selecting && (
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
				)}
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
						{ label: '二维码', icon: <QrCode size={15} />, onClick: () => setShowQr(true) },
						{ label: '在新窗口打开', icon: <ExternalLink size={15} />, onClick: () => window.open(item.url, '_blank', 'noopener,noreferrer') },
						{ label: '编辑', icon: <Pencil size={15} />, onClick: () => onEdit(item.id) },
						{ label: '删除', icon: <Trash2 size={15} />, danger: true, onClick: () => setConfirming(true) },
					]}
				/>
			)}

			{showQr && <QrCodeModal url={item.url} name={item.name} onClose={() => setShowQr(false)} />}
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
