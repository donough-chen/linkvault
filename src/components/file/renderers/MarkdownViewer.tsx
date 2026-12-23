import type { Ref } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { highlightCode } from '../../../utils/highlight';

interface MarkdownViewerProps {
	content: string;
	innerRef?: Ref<HTMLDivElement>;
}

export function MarkdownViewer({ content, innerRef }: MarkdownViewerProps) {
	return (
		<div ref={innerRef} className='md-view'>
			<ReactMarkdown
				remarkPlugins={[remarkGfm]}
				rehypePlugins={[rehypeSanitize]}
				components={{
					code({ node: _node, className, children, ...props }) {
						const match = /language-(\w+)/.exec(className || '');
						if (match) {
							const code = String(children).replace(/\n$/, '');
							return (
								<pre>
									<code className='hljs' dangerouslySetInnerHTML={{ __html: highlightCode(code, match[1]) }} />
								</pre>
							);
						}
						return (
							<code className={className} {...props}>
								{children}
							</code>
						);
					},
				}}
			>
				{content}
			</ReactMarkdown>
		</div>
	);
}
