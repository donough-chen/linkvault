import { useState, type DragEvent as ReactDragEvent } from 'react';
import { Check, Copy, ExternalLink, Eye, Heart, Pencil, QrCode, Trash2 } from 'lucide-react';
import type { FileItem } from '../../models/vault';
import { copyText } from '../../utils/clipboard';
import { formatBytes } from '../../utils/format';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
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
	const show = useToastStore((s) => s.show);
	const deleteFile = useVaultStore((s) => s.deleteFile);
	const toggleFileFavorite = useVaultStore((s) => s.toggleFileFavorite);

	const isPreview = item.openMode === 'preview';

	async function copy() {
		const ok = await copyText(item.url);
		show(ok ? '已复制链接' : '复制失败，请手动复制');
	}

	return (
		<article
			className={`file-item${selecting ? ' card--selecting' : ''}${selected ? ' card--selected' : ''}${dragging ? ' card--dragging' : ''}${dragOver ? ' card--dragover' : ''}`}
			draggable={draggable}
			onDragStart={onDragStart}
			onDragOver={onDragOver}
			onDrop={onDrop}
			onDragEnd={onDragEnd}
			onClick={selecting ? onToggleSelect : undefined}
		>
			{selecting && (
				<span className={`select-dot${selected ? ' on' : ''}`} aria-hidden>
					{selected && <Check size={14} />}
				</span>
			)}
			<span className='file-badge'>{(item.format ?? item.category).toUpperCase()}</span>
			<div className='file-info'>
				<div className='file-title'>
					<strong title={item.name}>{item.name}</strong>
					{!selecting && (
						<button
							type='button'
							className={`fav mini${item.favorite ? ' on' : ''}`}
							aria-label={item.favorite ? '取消收藏' : '收藏'}
							onClick={() => toggleFileFavorite(item.id)}
						>
							<Heart size={15} fill={item.favorite ? 'currentColor' : 'none'} />
						</button>
					)}
				</div>
				<small title={item.url}>{item.url}</small>
				<em>{[item.format?.toUpperCase(), item.size != null ? formatBytes(item.size) : null].filter(Boolean).join(' · ')}</em>
			</div>
			{!selecting && (
				<div className='file-actions'>
					{isPreview ? (
						<button type='button' className='btn btn--primary' onClick={() => onPreview(item)}>
							<Eye size={15} /> 预览
						</button>
					) : (
						<a className='btn btn--primary' href={item.url} target='_blank' rel='noopener noreferrer'>
							<ExternalLink size={15} /> 打开
						</a>
					)}
					<button type='button' className='btn' onClick={copy}>
						<Copy size={15} /> 复制
					</button>
					<button type='button' className='btn' title='二维码' aria-label='二维码' onClick={() => setShowQr(true)}>
						<QrCode size={15} />
					</button>
					<button type='button' className='btn' onClick={() => onEdit(item.id)}>
						<Pencil size={15} /> 编辑
					</button>
					<button type='button' className='btn' aria-label='删除' onClick={() => setConfirming(true)}>
						<Trash2 size={15} />
					</button>
				</div>
			)}
			{showQr && <QrCodeModal url={item.url} name={item.name} onClose={() => setShowQr(false)} />}
			{confirming && (
				<ConfirmDialog
					title='删除文件'
					message={<>确定删除「{item.name}」？删除后 3 秒内可撤销。</>}
					onClose={() => setConfirming(false)}
					actions={[
						{
							label: '删除',
							variant: 'danger',
							onClick: () => {
								setConfirming(false);
								deleteFile(item.id);
								show('已删除，点击撤销', { undo: true });
							},
						},
					]}
				/>
			)}
		</article>
	);
}
