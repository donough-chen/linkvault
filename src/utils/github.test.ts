import { describe, expect, it } from 'vitest';
import { toRawGithubUrl } from './github';

describe('toRawGithubUrl', () => {
	it('转换标准 blob 链接', () => {
		expect(toRawGithubUrl('https://github.com/facebook/react/blob/main/README.md')).toBe(
			'https://raw.githubusercontent.com/facebook/react/main/README.md',
		);
	});

	it('支持 http 与子路径', () => {
		expect(toRawGithubUrl('http://github.com/a/b/blob/dev/src/index.js')).toBe('https://raw.githubusercontent.com/a/b/dev/src/index.js');
	});

	it('支持 commit sha 作为 ref', () => {
		expect(toRawGithubUrl('https://github.com/a/b/blob/abc123def/pkg/data.csv')).toBe(
			'https://raw.githubusercontent.com/a/b/abc123def/pkg/data.csv',
		);
	});

	it('非 blob 链接返回 null', () => {
		expect(toRawGithubUrl('https://raw.githubusercontent.com/a/b/main/x.js')).toBeNull();
		expect(toRawGithubUrl('https://github.com/a/b/tree/main')).toBeNull();
		expect(toRawGithubUrl('https://example.com/x.js')).toBeNull();
	});
});
