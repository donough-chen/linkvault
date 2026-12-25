import { useEffect, useRef, useState, type SyntheticEvent } from 'react';

interface LazyImageProps {
	src: string;
	alt: string;
	onLoad?: (e: SyntheticEvent<HTMLImageElement>) => void;
	onError?: () => void;
}

/**
 * 手动懒加载图片：仅当接近视口时才设置 src 触发加载。
 * 相比原生 loading='lazy'，图片一旦加载完成便保留在 DOM 中，滚出视口后不会被浏览器丢弃位图，
 * 滚回时不会重新解码，避免卡顿；同时首屏只加载可见区域附近，节省带宽。
 */
export function LazyImage({ src, alt, onLoad, onError }: LazyImageProps) {
	const ref = useRef<HTMLImageElement>(null);
	const [entered, setEntered] = useState(false);

	useEffect(() => {
		setEntered(false);
		const el = ref.current;
		if (!el) return;
		// 不支持 IntersectionObserver 时直接加载
		if (typeof IntersectionObserver === 'undefined') {
			setEntered(true);
			return;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					setEntered(true);
					observer.disconnect();
				}
			},
			{ rootMargin: '600px' },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [src]);

	return (
		<img
			ref={ref}
			src={entered ? src : undefined}
			alt={alt}
			decoding='async'
			draggable={false}
			onLoad={onLoad}
			onError={onError}
		/>
	);
}
