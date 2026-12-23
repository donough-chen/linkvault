export interface GistFile {
	filename: string;
	content?: string;
	truncated?: boolean;
	raw_url?: string;
}

export interface GistResponse {
	id: string;
	description: string;
	updated_at: string;
	files: Record<string, GistFile>;
}

export interface GistCommit {
	version: string;
	committed_at: string;
}

const API = 'https://api.github.com';

function headers(token: string): Record<string, string> {
	return {
		Authorization: `Bearer ${token}`,
		Accept: 'application/vnd.github+json',
		'X-GitHub-Api-Version': '2022-11-28',
	};
}

export class GistError extends Error {
	status: number;
	constructor(status: number, message: string) {
		super(message);
		this.name = 'GistError';
		this.status = status;
	}
}

async function handleError(res: Response): Promise<never> {
	let apiMessage = '';
	try {
		const body = (await res.json()) as { message?: string };
		apiMessage = body?.message ?? '';
	} catch {
		// 忽略
	}
	if (res.status === 401) throw new GistError(401, 'Token 无效或已过期');
	if (res.status === 403) {
		if (res.headers.get('x-ratelimit-remaining') === '0') throw new GistError(403, '请求过于频繁，请稍后重试');
		throw new GistError(403, 'Token 缺少 gist 权限');
	}
	if (res.status === 404) throw new GistError(404, '找不到对应的 Gist，可能已被删除');
	if (res.status === 422) throw new GistError(422, `提交的数据格式不被接受${apiMessage ? `：${apiMessage}` : ''}`);
	throw new GistError(res.status, `请求失败（HTTP ${res.status}）${apiMessage ? `：${apiMessage}` : ''}`);
}

async function request(token: string, path: string, init: RequestInit = {}): Promise<Response> {
	return fetch(`${API}${path}`, {
		...init,
		headers: { ...headers(token), ...(init.headers ?? {}) },
	});
}

export async function createGist(token: string, description: string, files: Array<{ filename: string; content: string }>): Promise<GistResponse> {
	const payload = { description, public: false, files: Object.fromEntries(files.map((f) => [f.filename, { content: f.content }])) };
	const res = await request(token, '/gists', { method: 'POST', body: JSON.stringify(payload) });
	if (!res.ok) return handleError(res);
	return (await res.json()) as GistResponse;
}

export async function getGist(token: string, id: string): Promise<GistResponse> {
	const res = await request(token, `/gists/${id}`);
	if (!res.ok) return handleError(res);
	return (await res.json()) as GistResponse;
}

export async function patchGist(token: string, id: string, files: Array<{ filename: string; content: string }>, description?: string): Promise<GistResponse> {
	const payload: Record<string, unknown> = { files: Object.fromEntries(files.map((f) => [f.filename, { content: f.content }])) };
	if (description) payload.description = description;
	const res = await request(token, `/gists/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
	if (!res.ok) return handleError(res);
	return (await res.json()) as GistResponse;
}

export async function listGistCommits(token: string, id: string): Promise<GistCommit[]> {
	const res = await request(token, `/gists/${id}/commits`);
	if (!res.ok) return handleError(res);
	return (await res.json()) as GistCommit[];
}

/** 获取指定 revision（commit sha）的 Gist 快照，用于历史版本恢复。 */
export async function getGistRevision(token: string, id: string, sha: string): Promise<GistResponse> {
	const res = await request(token, `/gists/${id}/${sha}`);
	if (!res.ok) return handleError(res);
	return (await res.json()) as GistResponse;
}
