import { highlightCode } from '../../../utils/highlight';

interface CodeViewerProps {
	content: string;
	language?: string;
}

export function CodeViewer({ content, language }: CodeViewerProps) {
	return (
		<pre className='code-view'>
			<code className='hljs' dangerouslySetInnerHTML={{ __html: highlightCode(content, language) }} />
		</pre>
	);
}

interface TextViewerProps {
	content: string;
}

export function TextViewer({ content }: TextViewerProps) {
	return <pre className='code-view plain'>{content}</pre>;
}
