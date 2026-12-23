import type { Heading } from '../../../utils/markdown';

export function MarkdownToc({ headings }: { headings: Heading[] }) {
	function jump(id: string) {
		document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	return (
		<nav className='md-toc' aria-label='目录'>
			<div className='md-toc-title'>目录</div>
			<ul className='md-toc-list'>
				{headings.map((h) => (
					<li key={h.id} className={`md-toc-item md-toc-l${h.level}`}>
						<button type='button' onClick={() => jump(h.id)}>
							{h.text}
						</button>
					</li>
				))}
			</ul>
		</nav>
	);
}
