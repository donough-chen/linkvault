import { describe, expect, it } from 'vitest';
import { defaultOpenMode, extractFileName, fileExtension, inferFileCategory, inferFormat, isImageExtension } from './metadata';

describe('URL 元信息解析', () => {
	it('提取小写扩展名，忽略 query 与 hash', () => {
		expect(fileExtension('https://a.com/b/cat.PNG?x=1#frag')).toBe('png');
		expect(fileExtension('https://a.com/b/readme.md')).toBe('md');
		expect(fileExtension('https://a.com/b/noext')).toBe('');
	});

	it('推断 format，无扩展名返回 undefined', () => {
		expect(inferFormat('https://a.com/b/main-visual.webp')).toBe('webp');
		expect(inferFormat('https://a.com/b/noext')).toBeUndefined();
	});

	it('识别图片扩展名', () => {
		expect(isImageExtension('https://a.com/a.jpeg')).toBe(true);
		expect(isImageExtension('https://a.com/a.svg')).toBe(true);
		expect(isImageExtension('https://a.com/a.pdf')).toBe(false);
	});

	it('提取并解码文件名，空路径回退为「未命名」', () => {
		expect(extractFileName('https://a.com/b/my%20pic.png')).toBe('my pic.png');
		expect(extractFileName('https://a.com/')).toBe('未命名');
	});
});

describe('文件分类与打开方式推断', () => {
	it('扩展名映射到内置分类', () => {
		expect(inferFileCategory('https://a.com/b/readme.md')).toBe('md');
		expect(inferFileCategory('https://a.com/b/app.ts')).toBe('js');
		expect(inferFileCategory('https://a.com/b/demo.mp4')).toBe('video');
		expect(inferFileCategory('https://a.com/b/song.mp3')).toBe('audio');
		expect(inferFileCategory('https://a.com/b/data.csv')).toBe('csv');
		expect(inferFileCategory('https://a.com/b/noext')).toBeUndefined();
	});

	it('外开类与预览类分流', () => {
		expect(defaultOpenMode('html')).toBe('external');
		expect(defaultOpenMode('pdf')).toBe('external');
		expect(defaultOpenMode('video')).toBe('preview');
		expect(defaultOpenMode('audio')).toBe('preview');
		expect(defaultOpenMode('csv')).toBe('preview');
		expect(defaultOpenMode('js')).toBe('preview');
		expect(defaultOpenMode('md')).toBe('preview');
		expect(defaultOpenMode('json')).toBe('preview');
	});
});
