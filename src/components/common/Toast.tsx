import { useEffect } from 'react';
import { useToastStore } from '../../store/toastStore';
import { useVaultStore } from '../../store/vaultStore';
import { useT } from '../../i18n';

export function Toast() {
	const current = useToastStore((s) => s.current);
	const dismiss = useToastStore((s) => s.dismiss);
	const undoDelete = useVaultStore((s) => s.undoDelete);
	const { t } = useT();

	useEffect(() => {
		if (!current) return;
		const timer = setTimeout(() => dismiss(), current.undo ? 5000 : 3000);
		return () => clearTimeout(timer);
	}, [current, dismiss]);

	if (!current) return null;

	return (
		<div className='toast' role='status'>
			<span>{current.text}</span>
			{current.undo && (
				<button
					type='button'
					onClick={() => {
						undoDelete();
						dismiss();
					}}
				>
					{t('undo')}
				</button>
			)}
		</div>
	);
}
