export type LinkStatus = 'ok' | 'broken' | 'unknown';

export interface CheckResult {
	status: LinkStatus;
	/** HTTP 状态码（仅文件 HEAD 命中时可用） */
	http?: number;
	message?: string;
}

/** 图片通过 <img> 探测：跨域也可渲染，onerror 即可判定失效，可信度高。 */
function checkImage(url: string, timeoutMs: number): Promise<CheckResult> {
	return new Promise((resolve) => {
		const img = new Image();
		let done = false;
		const finish = (r: CheckResult) => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			resolve(r);
		};
		const timer = setTimeout(() => finish({ status: 'unknown', message: '检测超时' }), timeoutMs);
		img.onload = () => finish({ status: 'ok' });
		img.onerror = () => finish({ status: 'broken', message: '图片加载失败' });
		img.src = url;
	});
}

/** 文件通过 HEAD 请求探测：2xx 视为正常，4xx/5xx 视为失效；CORS/网络错误无法区分，标记为未知。 */
async function checkFile(url: string, timeoutMs: number): Promise<CheckResult> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		const res = await fetch(url, { method: 'HEAD', mode: 'cors', signal: controller.signal });
		if (res.ok) return { status: 'ok' };
		return { status: 'broken', http: res.status };
	} catch (e) {
		if ((e as Error)?.name === 'AbortError') return { status: 'unknown', message: '检测超时' };
		return { status: 'unknown', message: '无法确认（跨域或网络）' };
	} finally {
		clearTimeout(timer);
	}
}

/** 检测单个链接，图片用 <img>，文件用 HEAD。 */
export function checkLink(url: string, kind: 'image' | 'file', timeoutMs = 12000): Promise<CheckResult> {
	return kind === 'image' ? checkImage(url, timeoutMs) : checkFile(url, timeoutMs);
}

/** 以有限并发执行 worker，并在每次完成后回调进度。 */
export async function runWithConcurrency<T, R>(
	items: T[],
	worker: (item: T) => Promise<R>,
	limit = 6,
	onProgress?: (done: number, total: number) => void,
): Promise<R[]> {
	const results = new Array<R>(items.length);
	let next = 0;
	let completed = 0;
	async function run() {
		while (next < items.length) {
			const i = next++;
			results[i] = await worker(items[i]);
			completed += 1;
			onProgress?.(completed, items.length);
		}
	}
	await Promise.all(Array.from({ length: Math.min(Math.max(1, limit), items.length) }, run));
	return results;
}
