export interface Heading {
	level: number;
	text: string;
	id: string;
}

/** 把标题文本转成可用于锚点的 slug（保留中文与字母数字）。 */
export function slugifyHeading(text: string): string {
	const s = text
		.trim()
		.toLowerCase()
		.replace(/<[^>]+>/g, '')
		.replace(/[^\w\u4e00-\u9fa5]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return s || 'heading';
}

/** 从 Markdown 提取标题（h1–h6），跳过围栏代码块，返回带唯一 id 的目录。 */
export function extractHeadings(md: string): Heading[] {
	const lines = md.split(/\r?\n/);
	const headings: Heading[] = [];
	const counts = new Map<string, number>();
	let inFence = false;

	for (const line of lines) {
		if (/^\s*(```|~~~)/.test(line)) {
			inFence = !inFence;
			continue;
		}
		if (inFence) continue;

		const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
		if (!m) continue;
		const level = m[1].length;
		const text = m[2].trim();
		const base = slugifyHeading(text);
		const n = counts.get(base) ?? 0;
		counts.set(base, n + 1);
		const id = n === 0 ? base : `${base}-${n}`;
		headings.push({ level, text, id });
	}
	return headings;
}
