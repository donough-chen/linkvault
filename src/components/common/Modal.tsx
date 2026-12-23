import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useT } from '../../i18n';

interface ModalProps {
	title: string;
	onClose: () => void;
	children: ReactNode;
	wide?: boolean;
}

export function Modal({ title, onClose, children, wide }: ModalProps) {
	const { t } = useT();
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [onClose]);

	// 通过 Portal 渲染到 body，避免被卡片等祖先的 transform/overflow 裁切
	return createPortal(
		<div className='overlay' onMouseDown={(e) => e.target === e.currentTarget && onClose()} onClick={(e) => e.stopPropagation()}>
			<div className={`modal${wide ? ' modal--wide' : ''}`} role='dialog' aria-modal='true' aria-label={title}>
				<header className='modal-head'>
					<h2>{title}</h2>
					<button type='button' className='icon-btn' aria-label={t('close')} onClick={onClose}>
						<X size={18} />
					</button>
				</header>
				<div className='modal-body'>{children}</div>
			</div>
		</div>,
		document.body,
	);
}
