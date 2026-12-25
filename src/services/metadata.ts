/** 图片类条目支持的格式，用于 URL 扩展名推断与卡片展示。 */
export const IMAGE_FORMATS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif', 'bmp', 'ico']);

/** 从 URL 中取出小写扩展名（不含点）。无法识别时返回空串。 */
export function fileExtension(url: string): string {
	try {
		const name = new URL(url).pathname.split('/').pop() ?? '';
		return name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() ?? '';
	} catch {
		return url.match(/\.([a-z0-9]+)(?:[?#]|$)/i)?.[1].toLowerCase() ?? '';
	}
}

/** 推断条目的 format 字段：URL 扩展名小写；无扩展名返回 undefined。 */
export function inferFormat(url: string): string | undefined {
	const ext = fileExtension(url);
	return ext || undefined;
}

/** 是否可识别为图片扩展名。 */
export function isImageExtension(url: string): boolean {
	return IMAGE_FORMATS.has(fileExtension(url));
}

/** 从 URL 取文件名（最后一个路径段，解码），用于作为默认名称。 */
export function extractFileName(url: string): string {
	try {
		const name = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '');
		return name || '未命名';
	} catch {
		return '未命名';
	}
}

/**
 * 通过 <img> 加载读取自然像素尺寸。跨域也可读宽高；失败/超时返回 null（静默降级）。
 */
export function probeImageSize(url: string, timeoutMs = 8000): Promise<{ width: number; height: number } | null> {
	return new Promise((resolve) => {
		const img = new Image();
		let done = false;
		const finish = (value: { width: number; height: number } | null) => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			resolve(value);
		};
		const timer = setTimeout(() => finish(null), timeoutMs);
		img.onload = () => {
			const { naturalWidth: width, naturalHeight: height } = img;
			finish(width > 0 && height > 0 ? { width, height } : null);
		};
		img.onerror = () => finish(null);
		img.src = url;
	});
}

/**
 * 通过 HEAD 请求读取 Content-Length 获取体积。目标站未开放 CORS 时失败返回 null（静默降级）。
 */
export async function probeContentLength(url: string): Promise<number | null> {
	try {
		const res = await fetch(url, { method: 'HEAD', mode: 'cors' });
		if (!res.ok) return null;
		const len = res.headers.get('content-length');
		return len !== null ? Number(len) : null;
	} catch {
		return null;
	}
}

/** 扩展名 → 文件分类 id 映射（内置分类）。 */
const EXT_TO_FILE_CATEGORY: Record<string, string> = {
	html: 'html',
	htm: 'html',
	js: 'js',
	mjs: 'js',
	cjs: 'js',
	ts: 'js',
	jsx: 'js',
	tsx: 'js',
	css: 'css',
	json: 'json',
	txt: 'txt',
	text: 'txt',
	log: 'txt',
	md: 'md',
	markdown: 'md',
	mdx: 'md',
	pdf: 'pdf',
	csv: 'csv',
	mp4: 'video',
	webm: 'video',
	mov: 'video',
	mkv: 'video',
	avi: 'video',
	mp3: 'audio',
	wav: 'audio',
	aac: 'audio',
	flac: 'audio',
	ogg: 'audio',
	m4a: 'audio',
};

/** 外开类文件分类（其余默认弹窗预览）。视频/音频/CSV 已支持站内预览，故默认站内。 */
const EXTERNAL_FILE_CATEGORIES = new Set(['html', 'pdf']);

/** 根据 URL 扩展名推断文件分类 id；无法识别返回 undefined。 */
export function inferFileCategory(url: string): string | undefined {
	const ext = fileExtension(url);
	return ext ? EXT_TO_FILE_CATEGORY[ext] : undefined;
}

/** 分类 id → 该分类的规范展示格式（扩展名）。媒体类（video/audio）无唯一扩展名，不在此表。 */
const CATEGORY_TO_CANONICAL_FORMAT: Record<string, string> = {
	html: 'html',
	js: 'js',
	css: 'css',
	json: 'json',
	txt: 'txt',
	md: 'md',
	pdf: 'pdf',
	csv: 'csv',
};

/**
 * 按已确定的分类修正 format：
 * - URL 扩展名能映射回该分类时保留原扩展名（如 .ts 归入 js 时仍显示 ts）；
 * - 否则回退到该分类的规范扩展名（如 .php 被归入 html 时显示 html）；
 * - 媒体类无规范扩展名时保留 URL 扩展名（如 mp4/mp3）。
 */
export function formatForCategory(category: string, urlFormat: string | undefined): string | undefined {
	if (urlFormat && EXT_TO_FILE_CATEGORY[urlFormat] === category) return urlFormat;
	return CATEGORY_TO_CANONICAL_FORMAT[category] ?? urlFormat;
}

/** 分类默认打开方式。 */
export function defaultOpenMode(category: string): 'external' | 'preview' {
	return EXTERNAL_FILE_CATEGORIES.has(category) ? 'external' : 'preview';
}
