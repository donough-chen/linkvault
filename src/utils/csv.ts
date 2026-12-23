/**
 * 轻量 CSV 解析：支持逗号/制表符分隔、双引号包裹字段、字段内换行与 `""` 转义。
 * 返回二维字符串数组；空输入返回 []。
 */
export function parseCsv(content: string): string[][] {
	if (!content) return [];
	// 按首个非空行推断分隔符：含制表符则用 \t，否则用逗号
	const firstLine = content.slice(0, content.search(/\r?\n/) === -1 ? content.length : content.search(/\r?\n/));
	const delimiter = firstLine.includes('\t') ? '\t' : ',';

	const rows: string[][] = [];
	let row: string[] = [];
	let cell = '';
	let inQuotes = false;
	let i = 0;

	const pushCell = () => {
		row.push(cell);
		cell = '';
	};

	while (i < content.length) {
		const ch = content[i];
		if (inQuotes) {
			if (ch === '"') {
				if (content[i + 1] === '"') {
					cell += '"';
					i += 2;
					continue;
				}
				inQuotes = false;
				i += 1;
				continue;
			}
			cell += ch;
			i += 1;
			continue;
		}
		if (ch === '"' && cell === '') {
			inQuotes = true;
			i += 1;
			continue;
		}
		if (ch === delimiter) {
			pushCell();
			i += 1;
			continue;
		}
		if (ch === '\n' || ch === '\r') {
			if (ch === '\r' && content[i + 1] === '\n') i += 1;
			pushCell();
			// 丢弃整行皆空的行（常见尾部空行）
			if (!(row.length === 1 && row[0] === '')) rows.push(row);
			row = [];
			i += 1;
			continue;
		}
		cell += ch;
		i += 1;
	}
	pushCell();
	if (row.length === 1 && row[0] === '') {
		// 最后一行无内容，丢弃
	} else {
		rows.push(row);
	}
	return rows;
}
