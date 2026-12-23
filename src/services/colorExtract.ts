/** 从已加载的 <img> 提取平均主色；跨域被污染或失败时返回 null（静默降级）。 */
export function dominantColorFromImg(img: HTMLImageElement, size = 24): string | null {
	try {
		const canvas = document.createElement('canvas');
		canvas.width = size;
		canvas.height = size;
		const ctx = canvas.getContext('2d');
		if (!ctx) return null;
		ctx.drawImage(img, 0, 0, size, size);
		const data = ctx.getImageData(0, 0, size, size).data;
		let r = 0;
		let g = 0;
		let b = 0;
		let n = 0;
		for (let i = 0; i < data.length; i += 4) {
			if (data[i + 3] === 0) continue; // 跳过透明像素
			r += data[i];
			g += data[i + 1];
			b += data[i + 2];
			n++;
		}
		if (!n) return null;
		return toHex(r / n, g / n, b / n);
	} catch {
		return null;
	}
}

function toHex(r: number, g: number, b: number): string {
	const c = (v: number) => Math.round(v).toString(16).padStart(2, '0');
	return `#${c(r)}${c(g)}${c(b)}`;
}

/** 将 hex 颜色按 factor（0-1）变暗，用于主色渐变占位的第二段。 */
export function shadeColor(hex: string, factor = 0.72): string {
	const n = parseInt(hex.slice(1), 16);
	if (Number.isNaN(n)) return hex;
	const r = Math.round(((n >> 16) & 255) * factor);
	const g = Math.round(((n >> 8) & 255) * factor);
	const b = Math.round((n & 255) * factor);
	return toHex(r, g, b);
}
