import { useEffect, useRef, useState, type WheelEvent } from 'react';
import { ChevronLeft, ChevronRight, Copy, ExternalLink, Link2, Pencil, QrCode, Trash2, X } from 'lucide-react';
import type { ImageCategory, ImageItem } from '../../models/vault';
import { copyText } from '../../utils/clipboard';
import { imageHtml, imageMarkdown } from '../../utils/format';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
import { useT } from '../../i18n';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { QrCodeModal } from '../common/QrCodeModal';

interface LightboxProps {
	items: ImageItem[];
	index: number;
	categoryOf: (id: string) => ImageCategory | undefined;
	onClose: () => void;
	onNavigate: (index: number) => void;
	onEdit: (id: string) => void;
}

export function Lightbox({ items, index, categoryOf, onClose, onNavigate, onEdit }: LightboxProps) {
	const item = items[index];
	const category = categoryOf(item.category);
	const show = useToastStore((s) => s.show);
	const deleteImage = useVaultStore((s) => s.deleteImage);
	const { t } = useT();

	const [scale, setScale] = useState(1);
	const [pan, setPan] = useState({ x: 0, y: 0 });
	const [confirming, setConfirming] = useState(false);
	const [showQr, setShowQr] = useState(false);
	const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);

	// 切换图片时重置缩放与平移
	useEffect(() => {
		setScale(1);
		setPan({ x: 0, y: 0 });
	}, [index]);

	// 锁定背景滚动
	useEffect(() => {
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = prev;
		};
	}, []);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
			else if (e.key === 'ArrowRight') onNavigate((index + 1) % items.length);
			else if (e.key === 'ArrowLeft') onNavigate((index - 1 + items.length) % items.length);
			else if (e.key.toLowerCase() === 'c') void copyLink();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [index, items.length]);

	async function copyLink() {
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

	function remove() {
		setConfirming(false);
		deleteImage(item.id);
		show(t('deletedUndo'), { undo: true });
		const nextLen = items.length - 1;
		if (nextLen === 0) onClose();
		else onNavigate(Math.min(index, nextLen - 1));
	}

	function onWheel(e: WheelEvent) {
		e.preventDefault();
		const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
		const ns = Math.min(5, Math.max(1, scale * factor));
		setScale(ns);
		if (ns <= 1.001) setPan({ x: 0, y: 0 });
	}

	function onDoubleClick() {
		if (scale > 1.001) {
			setScale(1);
			setPan({ x: 0, y: 0 });
		} else {
			setScale(2.5);
		}
	}

	function onPointerDown(e: React.PointerEvent) {
		if (scale <= 1.001) return;
		dragRef.current = { startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
		e.currentTarget.setPointerCapture(e.pointerId);
	}

	function onPointerMove(e: React.PointerEvent) {
		if (!dragRef.current) return;
		setPan({ x: dragRef.current.panX + e.clientX - dragRef.current.startX, y: dragRef.current.panY + e.clientY - dragRef.current.startY });
	}

	function onPointerUp() {
		dragRef.current = null;
	}

	return (
		<div className='lightbox' role='dialog' aria-modal='true' aria-label={item.name} onClick={onClose}>
			<button type='button' className='lightbox-close' aria-label={t('close')} onClick={onClose}>
				<X size={22} />
			</button>

			{index > 0 && (
				<button
					type='button'
					className='lightbox-nav lightbox-nav--prev'
					aria-label={t('prev')}
					onClick={(e) => {
						e.stopPropagation();
						onNavigate(index - 1);
					}}
				>
					<ChevronLeft size={26} />
				</button>
			)}
			{index < items.length - 1 && (
				<button
					type='button'
					className='lightbox-nav lightbox-nav--next'
					aria-label={t('next')}
					onClick={(e) => {
						e.stopPropagation();
						onNavigate(index + 1);
					}}
				>
					<ChevronRight size={26} />
				</button>
			)}

			<div
				className='lightbox-stage'
				onClick={(e) => e.stopPropagation()}
				onWheel={onWheel}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={onPointerUp}
				onDoubleClick={onDoubleClick}
			>
				<img
					src={item.url}
					alt={item.name}
					draggable={false}
					style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`, cursor: scale > 1.001 ? 'grab' : 'zoom-in' }}
				/>
			</div>

			<aside className='lightbox-panel' onClick={(e) => e.stopPropagation()}>
				<div className='lightbox-title'>
					{category?.color && <i className='chip-dot' style={{ background: category.color }} />}
					<h2>{item.name}</h2>
				</div>
				<p className='lightbox-url' title={item.url}>
					{item.url}
				</p>
				<dl className='lightbox-meta'>
					<div>
						<dt>{t('categoryLabel')}</dt>
						<dd>{category?.name ?? t('uncategorized')}</dd>
					</div>
					<div>
						<dt>{t('formatLabel')}</dt>
						<dd>{item.format?.toUpperCase() ?? '—'}</dd>
					</div>
					<div>
						<dt>{t('dimensions')}</dt>
						<dd>{item.width != null && item.height != null ? `${item.width}×${item.height}` : '—'}</dd>
					</div>
					<div>
						<dt>{t('updatedAtLabel')}</dt>
						<dd>{new Date(item.updatedAt).toLocaleString()}</dd>
					</div>
				</dl>
				{item.tags && item.tags.length > 0 && (
					<div className='lightbox-tags'>
						{item.tags.map((t) => (
							<span key={t} className='tag'>
								#{t}
							</span>
						))}
					</div>
				)}
				{item.note && <p className='lightbox-note'>{item.note}</p>}
				<div className='lightbox-actions'>
					<button type='button' className='btn' onClick={copyLink}>
						<Link2 size={15} /> {t('copyLink')}
					</button>
					<button type='button' className='btn' onClick={() => setShowQr(true)}>
						<QrCode size={15} /> {t('qrcode')}
					</button>
					<button type='button' className='btn' onClick={copyMd}>
						<Copy size={15} /> Markdown
					</button>
					<button type='button' className='btn' onClick={copyHtml}>
						<Copy size={15} /> HTML
					</button>
					<a className='btn' href={item.url} target='_blank' rel='noopener noreferrer'>
						<ExternalLink size={15} /> {t('openOriginal')}
					</a>
					<button type='button' className='btn' onClick={() => onEdit(item.id)}>
						<Pencil size={15} /> {t('edit')}
					</button>
					<button type='button' className='btn btn--danger' onClick={() => setConfirming(true)}>
						<Trash2 size={15} /> {t('del')}
					</button>
				</div>
			</aside>

			<div className='lightbox-counter'>
				{t('lightboxCounter', { index: index + 1, total: items.length })}
			</div>

			{showQr && <QrCodeModal url={item.url} name={item.name} onClose={() => setShowQr(false)} />}
			{confirming && (
				<ConfirmDialog
					title={t('deleteImage')}
					message={t('confirmDeleteItem', { name: item.name })}
					onClose={() => setConfirming(false)}
					actions={[{ label: t('del'), variant: 'danger', onClick: remove }]}
				/>
			)}
		</div>
	);
}
