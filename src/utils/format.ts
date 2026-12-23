import type { FileItem, ImageItem } from '../models/vault';

function escapeHtml(s: string): string {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function formatBytes(n: number): string {
	if (!Number.isFinite(n) || n < 0) return '—';
	if (n < 1024) return `${n} B`;
	if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
	if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
	return `${(n / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

/** 图片卡片元信息行：格式 · 尺寸 · 体积，缺失项自动省略。 */
export function imageMetaLine(item: ImageItem): string {
	const parts: string[] = [];
	if (item.format) parts.push(item.format.toUpperCase());
	if (item.width != null && item.height != null) parts.push(`${item.width}×${item.height}`);
	if (item.size != null) parts.push(formatBytes(item.size));
	return parts.join(' · ');
}

/** 图片的 Markdown 语法：`![名称](链接)`。 */
export function imageMarkdown(item: ImageItem): string {
	return `![${item.name}](${item.url})`;
}

/** 图片的 HTML `<img>` 标签。 */
export function imageHtml(item: ImageItem): string {
	return `<img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.name)}" />`;
}

/** 文件的 Markdown 链接语法：`[名称](链接)`。 */
export function fileMarkdown(item: FileItem): string {
	return `[${item.name}](${item.url})`;
}

/** 相对时间描述，用于同步状态。 */
export function relativeTime(iso: string): string {
	const diff = Date.now() - new Date(iso).getTime();
	const sec = Math.floor(diff / 1000);
	if (sec < 60) return '刚刚';
	const min = Math.floor(sec / 60);
	if (min < 60) return `${min} 分钟前`;
	const hr = Math.floor(min / 60);
	if (hr < 24) return `${hr} 小时前`;
	return `${Math.floor(hr / 24)} 天前`;
}
