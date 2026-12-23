import { useEffect, useRef, useState } from 'react';

/**
 * 列表超过阈值时启用增量渲染（无限滚动）。
 * 初始渲染 `threshold` 条，滚动接近底部（rootMargin 内）时每次追加 `step` 条。
 */
export function useInfiniteList(total: number, threshold = 500, step = 100) {
	const enabled = total > threshold;
	const [count, setCount] = useState(() => (enabled ? threshold : total));
	const sentinelRef = useRef<HTMLDivElement>(null);

	const totalRef = useRef(total);
	totalRef.current = total;
	const stepRef = useRef(step);
	stepRef.current = step;

	// 数据变化时重置可见数量
	useEffect(() => {
		setCount(enabled ? threshold : total);
	}, [total, enabled, threshold]);

	useEffect(() => {
		if (!enabled) return;
		const el = sentinelRef.current;
		if (!el) return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					setCount((c) => Math.min(c + stepRef.current, totalRef.current));
				}
			},
			{ rootMargin: '800px' },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [enabled]);

	return { count, enabled, sentinelRef };
}
