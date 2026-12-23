import { Inbox } from 'lucide-react';

interface EmptyStateProps {
	title: string;
	hint?: string;
	action?: { label: string; onClick: () => void };
}

export function EmptyState({ title, hint, action }: EmptyStateProps) {
	return (
		<div className='empty'>
			<div className='empty-art' aria-hidden>
				<Inbox size={40} strokeWidth={1.5} />
			</div>
			<h2>{title}</h2>
			{hint && <p>{hint}</p>}
			{action && (
				<button type='button' className='btn btn--primary' onClick={action.onClick}>
					{action.label}
				</button>
			)}
		</div>
	);
}
