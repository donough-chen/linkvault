export interface FetchTextResult {
	ok: boolean;
	content?: string;
	status?: number;
	error?: string;
}

/**
 * 拉取远端文本内容用于站内预览，受 CORS 限制。
 * 15 秒超时；失败返回 ok:false，由调用方走降级 UI。
 */
export async function fetchText(url: string, timeoutMs = 15000): Promise<FetchTextResult> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		const res = await fetch(url, { signal: controller.signal, mode: 'cors' });
		if (!res.ok) return { ok: false, status: res.status };
		const content = await res.text();
		return { ok: true, content };
	} catch (e) {
		const name = (e as Error)?.name;
		return { ok: false, error: name === 'AbortError' ? '请求超时' : '网络错误或源站未允许跨域访问' };
	} finally {
		clearTimeout(timer);
	}
}
