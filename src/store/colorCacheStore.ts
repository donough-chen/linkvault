import { create } from 'zustand';

const KEY = 'linkvault:colors:v1';
const MAX = 300;

function disk() {
	return typeof localStorage === 'undefined' ? null : localStorage;
}

function read(): Record<string, string> {
	const d = disk();
	if (!d) return {};
	const raw = d.getItem(KEY);
	if (!raw) return {};
	try {
		return JSON.parse(raw) as Record<string, string>;
	} catch {
		return {};
	}
}

interface ColorCacheState {
	colors: Record<string, string>;
	set(url: string, color: string): void;
}

/** 图片主色缓存（url → hex），用于加载前的渐变占位。 */
export const useColorCacheStore = create<ColorCacheState>((set, get) => ({
	colors: read(),
	set: (url, color) => {
		const colors = { ...get().colors, [url]: color };
		// 简单轮转：超过上限删除最旧的一半
		const keys = Object.keys(colors);
		if (keys.length > MAX) {
			for (const k of keys.slice(0, Math.floor(MAX / 2))) delete colors[k];
		}
		const d = disk();
		if (d) d.setItem(KEY, JSON.stringify(colors));
		set({ colors });
	},
}));
