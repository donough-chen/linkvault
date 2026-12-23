import { useState, type KeyboardEvent } from 'react';

function isPrimitive(v: unknown): boolean {
	return v === null || typeof v !== 'object';
}

function keyLabel(name: string | undefined): string {
	return name === undefined ? '' : `${JSON.stringify(name)}: `;
}

function summary(v: unknown): string {
	if (Array.isArray(v)) return `${v.length} 项`;
	if (v && typeof v === 'object') return `${Object.keys(v).length} 键`;
	return '';
}

interface JsonNodeProps {
	name?: string;
	value: unknown;
	depth: number;
}

function JsonNode({ name, value, depth }: JsonNodeProps) {
	const [collapsed, setCollapsed] = useState(depth >= 2);

	if (isPrimitive(value)) {
		let el: JSX.Element;
		if (value === null) el = <span className='jt-null'>null</span>;
		else if (typeof value === 'boolean') el = <span className='jt-bool'>{String(value)}</span>;
		else if (typeof value === 'number') el = <span className='jt-num'>{String(value)}</span>;
		else el = <span className='jt-str'>{JSON.stringify(value)}</span>;
		return (
			<div className='jt-line'>
				<span className='jt-key'>{keyLabel(name)}</span>
				{el}
			</div>
		);
	}

	const isArr = Array.isArray(value);
	const entries: Array<[string, unknown]> = isArr
		? (value as unknown[]).map((v, i) => [String(i), v])
		: Object.entries(value as Record<string, unknown>);

	function onToggle() {
		setCollapsed((c) => !c);
	}
	function onKey(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			onToggle();
		}
	}

	return (
		<div className='jt-node'>
			<div className='jt-line jt-head' role='button' tabIndex={0} onClick={onToggle} onKeyDown={onKey} aria-expanded={!collapsed}>
				<span className='jt-toggle' aria-hidden>
					{collapsed ? '▸' : '▾'}
				</span>
				<span className='jt-key'>{keyLabel(name)}</span>
				<span className='jt-punct'>{isArr ? '[' : '{'}</span>
				{collapsed && <span className='jt-summary'>{summary(value)}</span>}
				{collapsed && <span className='jt-punct'>{isArr ? ']' : '}'}</span>}
			</div>
			{!collapsed && (
				<>
					<div className='jt-children'>
						{entries.map(([k, v]) => (
							<JsonNode key={k} name={isArr ? undefined : k} value={v} depth={depth + 1} />
						))}
					</div>
					<div className='jt-line'>
						<span className='jt-punct'>{isArr ? ']' : '}'}</span>
					</div>
				</>
			)}
		</div>
	);
}

export function JsonViewer({ value }: { value: unknown }) {
	return (
		<div className='json-tree'>
			<JsonNode value={value} depth={0} />
		</div>
	);
}
