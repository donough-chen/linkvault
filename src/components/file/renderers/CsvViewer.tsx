import { parseCsv } from '../../../utils/csv';

export function CsvViewer({ content }: { content: string }) {
	const rows = parseCsv(content);
	if (!rows.length) return <p className='preview-error'>CSV 内容为空，无法解析。</p>;

	const header = rows[0];
	const body = rows.slice(1);
	const hasHeader = header.length > 0;

	return (
		<div className='csv-table-wrap'>
			<table className='csv-table'>
				{hasHeader && (
					<thead>
						<tr>
							{header.map((h, i) => (
								<th key={i}>{h || `列 ${i + 1}`}</th>
							))}
						</tr>
					</thead>
				)}
				<tbody>
					{body.map((row, r) => (
						<tr key={r}>
							{header.map((_, c) => (
								<td key={c}>{row[c] ?? ''}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
