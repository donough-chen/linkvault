import type { ReactNode } from 'react';
import { Modal } from './Modal';

export interface ConfirmAction {
	label: string;
	variant?: 'primary' | 'danger' | 'default';
	onClick: () => void;
}

interface ConfirmDialogProps {
	title: string;
	message: ReactNode;
	actions: ConfirmAction[];
	onClose: () => void;
}

export function ConfirmDialog({ title, message, actions, onClose }: ConfirmDialogProps) {
	return (
		<Modal title={title} onClose={onClose}>
			<div className='confirm-body'>{message}</div>
			<footer className='confirm-actions'>
				{actions.map((a) => (
					<button key={a.label} type='button' className={`btn btn--${a.variant ?? 'default'}`} onClick={a.onClick}>
						{a.label}
					</button>
				))}
				<button type='button' className='btn btn--ghost' onClick={onClose}>
					取消
				</button>
			</footer>
		</Modal>
	);
}
