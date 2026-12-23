import { useState, type DragEvent as ReactDragEvent } from 'react';
import { Check, Copy, CopyPlus, ExternalLink, Eye, Heart, Pencil, QrCode, Trash2 } from 'lucide-react';
import type { FileItem } from '../../models/vault';
import { copyText } from '../../utils/clipboard';
import { formatBytes } from '../../utils/format';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
import { useVisitStatsStore } from '../../store/visitStatsStore';
import { useT } from '../../i18n';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { QrCodeModal } from '../common/QrCodeModal';

interface FileCardProps {
	item: FileItem;
	onEdit: (id: string) => void;
	onPreview: (item: FileItem) => void;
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

export function FileCard({
	item,
	onEdit,
	onPreview,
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
}: FileCardProps) {
	const [confirming, setConfirming] = useState(false);
	const [showQr, setShowQr] = useState(false);
	const { t } = useT();
	const show = useToastStore((s) => s.show);
	const deleteFile = useVaultStore((s) => s.deleteFile);
	const toggleFileFavorite = useVaultStore((s) => s.toggleFileFavorite);
	const duplicateFile = useVaultStore((s) => s.duplicateFile);
	const recordVisit = useVisitStatsStore((s) => s.record);

	const isPreview = item.openMode === 'preview';

	async function copy() {
		const ok = await copyText(item.url);
		show(ok ? t('copiedLink') : t('copyFailed'));
	}

	return (
		<article
			className={`card file-card${selecting ? ' card--selecting' : ''}${selected ? ' card--selected' : ''}${dragging ? ' card--dragging' : ''}${dragOver ? ' card--dragover' : ''}`}
			draggable={draggable}
			onDragStart={onDragStart}
			onDragOver={onDragOver}
			onDrop={onDrop}
			onDragEnd={onDragEnd}
			onClick={selecting ? onToggleSelect : undefined}
		>
			<div className='file-card-media'>
				{selecting && (
					<span className={`select-dot${selected ? ' on' : ''}`} aria-hidden>
						{selected && <Check size={14} />}
					</span>
				)}
				<span className='file-card-type'>{(item.format ?? item.category).toUpperCase()}</span>
				{!selecting && (
					<button
						type='button'
						className={`fav${item.favorite ? ' on' : ''}`}
						aria-label={item.favorite ? t('unfavorite') : t('favorite')}
						onClick={() => toggleFileFavorite(item.id)}
					>
						<Heart size={16} fill={item.favorite ? 'currentColor' : 'none'} />
					</button>
				)}
			</div>
			<div className='card-body'>
				<strong title={item.name}>{item.name}</strong>
				<small title={item.url}>{item.url}</small>
				<em>{[item.format?.toUpperCase(), item.size != null ? formatBytes(item.size) : null].filter(Boolean).join(' · ')}</em>
				{!selecting && (
					<div className='file-actions'>
						{isPreview ? (
							<button type='button' className='btn btn--primary' title={t('preview')} aria-label={t('preview')} onClick={() => onPreview(item)}>
								<Eye size={15} />
							</button>
						) : (
							<a className='btn btn--primary' title={t('open')} aria-label={t('open')} href={item.url} target='_blank'  rel='noopener noreferrer' onClick={() => recordVisit(item.id)}>
								<ExternalLink size={15} />
							</a>
						)}
						<button type='button' className='btn' title={t('copy')} aria-label={t('copy')} onClick={copy}>
							<Copy size={15} />
						</button>
						<button type='button' className='btn' title={t('duplicateItem')} aria-label={t('duplicateItem')} onClick={() => { duplicateFile(item.id); show(t('duplicatedItem')); }}>
							<CopyPlus size={15} />
						</button>
						<button type='button' className='btn' title={t('qrcode')} aria-label={t('qrcode')} onClick={() => setShowQr(true)}>
							<QrCode size={15} />
						</button>
						<button type='button' className='btn' title={t('edit')} aria-label={t('edit')} onClick={() => onEdit(item.id)}>
							<Pencil size={15} />
						</button>
						<button type='button' className='btn' title={t('del')} aria-label={t('del')} onClick={() => setConfirming(true)}>
							<Trash2 size={15} />
						</button>
					</div>
				)}
			</div>
			{showQr && <QrCodeModal url={item.url} name={item.name} onClose={() => setShowQr(false)} />}
			{confirming && (
				<ConfirmDialog
					title={t('deleteFile')}
					message={t('confirmDeleteItem', { name: item.name })}
					onClose={() => setConfirming(false)}
					actions={[
						{
							label: t('del'),
							variant: 'danger',
							onClick: () => {
								setConfirming(false);
								deleteFile(item.id);
								show(t('deletedUndo'), { undo: true });
							},
						},
					]}
				/>
			)}
		</article>
	);
}
