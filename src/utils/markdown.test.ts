import { describe, expect, it } from 'vitest';
import { extractHeadings, slugifyHeading } from './markdown';

describe('slugifyHeading', () => {
	it('英文转小写连字符', () => {
		expect(slugifyHeading('Hello World')).toBe('hello-world');
	});
	it('保留中文', () => {
		expect(slugifyHeading('快速 开始')).toBe('快速-开始');
	});
	it('空标题回退', () => {
		expect(slugifyHeading('###')).toBe('heading');
	});
});

describe('extractHeadings', () => {
	it('提取多级标题', () => {
		const md = '# 一级\n\n## 二级\n\n### 三级\n正文';
		const hs = extractHeadings(md);
		expect(hs.map((h) => [h.level, h.text])).toEqual([
			[1, '一级'],
			[2, '二级'],
			[3, '三级'],
		]);
	});

	it('跳过围栏代码块内的 #', () => {
		const md = '# 标题\n\n```js\n# 不是标题\n```\n\n## 真标题';
		const hs = extractHeadings(md);
		expect(hs.map((h) => h.text)).toEqual(['标题', '真标题']);
	});

	it('重复标题生成唯一 id', () => {
		const md = '# 同名\n\n# 同名';
		const hs = extractHeadings(md);
		expect(hs[0].id).not.toBe(hs[1].id);
	});
});
