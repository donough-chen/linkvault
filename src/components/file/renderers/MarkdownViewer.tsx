import { createElement, type ReactNode, type Ref } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { highlightCode } from '../../../utils/highlight';
import type { Heading } from '../../../utils/markdown';

interface MarkdownViewerProps {
	content: string;
	headings?: Heading[];
	innerRef?: Ref<HTMLDivElement>;
}

export function MarkdownViewer({ content, headings, innerRef }: MarkdownViewerProps) {
	// 按文档顺序消费 headings，为标题生成与目录一致的锚点 id
	let headingIdx = 0;
	const nextHeadingId = () => headings?.[headingIdx++]?.id;

	function heading(tag: string) {
		return function Heading({ children }: { children?: ReactNode }) {
			return createElement(tag, { id: nextHeadingId() }, children);
		};
	}

	return (
		<div ref={innerRef} className='md-view'>
			<ReactMarkdown
				remarkPlugins={[remarkGfm]}
				rehypePlugins={[rehypeSanitize]}
				components={{
					h1: heading('h1'),
					h2: heading('h2'),
					h3: heading('h3'),
					h4: heading('h4'),
					h5: heading('h5'),
					h6: heading('h6'),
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
