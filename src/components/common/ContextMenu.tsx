import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface ContextMenuItem {
	label: string;
	icon?: ReactNode;
	danger?: boolean;
	onClick: () => void;
}

interface ContextMenuProps {
	x: number;
	y: number;
	items: ContextMenuItem[];
	onClose: () => void;
}

/** 定位在 (x, y) 的右键上下文菜单，自动收进视口，点击外部/Esc/滚动时关闭。 */
export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
	const ref = useRef<HTMLDivElement>(null);

	// 在绘制前完成视口收进，避免菜单先出现在错误位置再跳动
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const r = el.getBoundingClientRect();
		let nx = x;
		let ny = y;
		if (nx + r.width > window.innerWidth - 8) nx = window.innerWidth - r.width - 8;
		if (ny + r.height > window.innerHeight - 8) ny = window.innerHeight - r.height - 8;
		el.style.left = `${Math.max(8, nx)}px`;
		el.style.top = `${Math.max(8, ny)}px`;
	}, [x, y]);

	useEffect(() => {
		const onDown = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) onClose();
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
		};
		const onMove = () => onClose();
		window.addEventListener('mousedown', onDown);
		window.addEventListener('keydown', onKey);
		window.addEventListener('scroll', onMove, true);
		window.addEventListener('resize', onMove);
		return () => {
			window.removeEventListener('mousedown', onDown);
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('scroll', onMove, true);
			window.removeEventListener('resize', onMove);
		};
	}, [onClose]);

	// 通过 Portal 渲染到 body，脱离卡片的 transform/overflow 上下文，避免被裁切
	return createPortal(
		<div className='context-menu' ref={ref} role='menu' style={{ left: x, top: y }}>
			{items.map((it) => (
				<button
					key={it.label}
					type='button'
					role='menuitem'
					className={it.danger ? 'danger' : ''}
					onClick={() => {
						onClose();
						it.onClick();
					}}
				>
					{it.icon}
					<span>{it.label}</span>
				</button>
			))}
		</div>,
		document.body,
	);
}
