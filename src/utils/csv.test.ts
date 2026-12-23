import { describe, expect, it } from 'vitest';
import { parseCsv } from './csv';

describe('parseCsv', () => {
	it('解析基本逗号分隔', () => {
		expect(parseCsv('a,b,c\n1,2,3')).toEqual([
			['a', 'b', 'c'],
			['1', '2', '3'],
		]);
	});

	it('支持双引号包裹字段与内嵌逗号', () => {
		expect(parseCsv('"a,b",c\n"x",y')).toEqual([
			['a,b', 'c'],
			['x', 'y'],
		]);
	});

	it('支持字段内换行', () => {
		expect(parseCsv('a,"line1\nline2",c')).toEqual([['a', 'line1\nline2', 'c']]);
	});

	it('支持 "" 转义', () => {
		expect(parseCsv('"say ""hi""",x')).toEqual([['say "hi"', 'x']]);
	});

	it('按制表符分隔', () => {
		expect(parseCsv('a\tb\n1\t2')).toEqual([
			['a', 'b'],
			['1', '2'],
		]);
	});

	it('空输入返回空数组', () => {
		expect(parseCsv('')).toEqual([]);
	});

	it('忽略末尾空行', () => {
		expect(parseCsv('a,b\n1,2\n')).toEqual([
			['a', 'b'],
			['1', '2'],
		]);
	});
});
