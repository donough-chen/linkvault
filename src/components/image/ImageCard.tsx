import { useState, type DragEvent as ReactDragEvent, type MouseEvent as ReactMouseEvent, type SyntheticEvent as ReactSyntheticEvent } from 'react';
import { Check, Copy, CopyPlus, ExternalLink, Heart, Link2, Pencil, QrCode, Trash2 } from 'lucide-react';
import type { ImageCategory, ImageItem } from '../../models/vault';
import { inferFormat } from '../../services/metadata';
import { dominantColorFromImg, shadeColor } from '../../services/colorExtract';
import { copyText } from '../../utils/clipboard';
import { imageHtml, imageMarkdown, imageMetaLine } from '../../utils/format';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
import { useColorCacheStore } from '../../store/colorCacheStore';
import { useT } from '../../i18n';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ContextMenu } from '../common/ContextMenu';
import { QrCodeModal } from '../common/QrCodeModal';
import { LazyImage } from './LazyImage';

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
	const { t } = useT();
	const show = useToastStore((s) => s.show);
	const deleteImage = useVaultStore((s) => s.deleteImage);
	const toggleFavorite = useVaultStore((s) => s.toggleFavorite);
	const fillImageMeta = useVaultStore((s) => s.fillImageMeta);
	const duplicateImage = useVaultStore((s) => s.duplicateImage);
	const color = useColorCacheStore((s) => s.colors[item.url]);
	const setColor = useColorCacheStore((s) => s.set);
	const meta = imageMetaLine(item);
	const placeholderBg = color ? { background: `linear-gradient(135deg, ${color}, ${shadeColor(color)})` } : undefined;

	async function copy() {
		const ok = await copyText(item.url);
		show(ok ? t('copiedLink') : t('copyFailed'));
	}

	async function copyMd() {
		const ok = await copyText(imageMarkdown(item));
		show(ok ? t('copiedMarkdown') : t('copyFailed'));
	}

	async function copyHtml() {
		const ok = await copyText(imageHtml(item));
		show(ok ? t('copiedHtml') : t('copyFailed'));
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
		// 提取主色并缓存，供下次加载前的渐变占位（LQIP 近似）。
		if (!color) {
			const c = dominantColorFromImg(el);
			if (c) setColor(item.url, c);
		}
	}

	// 手动懒加载：进入视口附近才加载，加载完成后保留在 DOM，避免滚回时重新解码。
	const imgEl = (
		<LazyImage
			src={item.url}
			alt={item.name}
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
						<span>{t('linkBroken')}</span>
						{!selecting && (
							<button type='button' className='btn btn--ghost' onClick={() => setFailed(false)}>
								{t('retry')}
							</button>
						)}
					</div>
				) : selecting ? (
					<>
						{imgEl}
						{!loaded && <div className={color ? 'card-media-ph' : 'skeleton card-media-skeleton'} aria-hidden style={placeholderBg} />}
					</>
				) : (
					<>
						<button type='button' className='card-media-open' aria-label={t('openLarge')} onClick={onOpen}>
							{imgEl}
						</button>
						{!loaded && <div className={color ? 'card-media-ph' : 'skeleton card-media-skeleton'} aria-hidden style={placeholderBg} />}
					</>
				)}
				{!selecting && (
					<>
						<button
							type='button'
							className={`fav${item.favorite ? ' on' : ''}`}
							aria-label={item.favorite ? t('unfavorite') : t('favorite')}
							onClick={() => toggleFavorite(item.id)}
						>
							<Heart size={16} fill={item.favorite ? 'currentColor' : 'none'} />
						</button>
						<div className='card-actions'>
							<button type='button' title={t('copy')} aria-label={t('copy')} onClick={copy}>
								<Copy size={15} />
							</button>
							<button type='button' title={t('edit')} aria-label={t('edit')} onClick={() => onEdit(item.id)}>
								<Pencil size={15} />
							</button>
							<button type='button' className='danger' title={t('del')} aria-label={t('del')} onClick={() => setConfirming(true)}>
								<Trash2 size={15} />
							</button>
						</div>
					</>
				)}
			</div>
			<div className='card-body'>
				<strong title={item.name}>{item.name}</strong>
				{meta && <small>{meta}</small>}
			</div>

			{menu && (
				<ContextMenu
					x={menu.x}
					y={menu.y}
					onClose={() => setMenu(null)}
					items={[
						{ label: t('copyLink'), icon: <Link2 size={15} />, onClick: () => void copy() },
						{ label: t('copyMarkdown'), icon: <Copy size={15} />, onClick: () => void copyMd() },
						{ label: t('copyHtml'), icon: <Copy size={15} />, onClick: () => void copyHtml() },
						{ label: t('qrcode'), icon: <QrCode size={15} />, onClick: () => setShowQr(true) },
						{ label: t('openNewTab'), icon: <ExternalLink size={15} />, onClick: () => window.open(item.url, '_blank', 'noopener,noreferrer') },
						{ label: t('edit'), icon: <Pencil size={15} />, onClick: () => onEdit(item.id) },
						{ label: t('duplicateItem'), icon: <CopyPlus size={15} />, onClick: () => { duplicateImage(item.id); show(t('duplicatedItem')); } },
						{ label: t('del'), icon: <Trash2 size={15} />, danger: true, onClick: () => setConfirming(true) },
					]}
				/>
			)}

			{showQr && <QrCodeModal url={item.url} name={item.name} onClose={() => setShowQr(false)} />}
			{confirming && (
				<ConfirmDialog
					title={t('deleteImage')}
					message={t('confirmDeleteItem', { name: item.name })}
					onClose={() => setConfirming(false)}
					actions={[
						{
							label: t('del'),
							variant: 'danger',
							onClick: () => {
								setConfirming(false);
								deleteImage(item.id);
								show(t('deletedUndo'), { undo: true });
							},
						},
					]}
				/>
			)}
		</article>
	);
}
