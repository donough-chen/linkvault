import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useT } from '../../i18n';

export function BackToTop() {
	const { t } = useT();
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const onScroll = () => setVisible(window.scrollY > 400);
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, []);

	if (!visible) return null;

	return (
		<button
			type='button'
			className='back-top'
			aria-label={t('backToTop')}
			onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
		>
			<ArrowUp size={20} />
		</button>
	);
}
