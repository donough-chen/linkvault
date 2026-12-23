/**
 * 把 GitHub 网页链接（`github.com/<owner>/<repo>/blob/<ref>/<path>`）转为 raw 链接
 * （`raw.githubusercontent.com/<owner>/<repo>/<ref>/<path>`），便于直接取原始内容。
 * 不匹配时返回 null。
 */
export function toRawGithubUrl(url: string): string | null {
	const m = url.match(/^https?:\/\/github\.com\/([^/\s]+)\/([^/\s]+)\/blob\/([^/]+)\/(.+)$/i);
	if (!m) return null;
	const [, owner, repo, ref, path] = m;
	return `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path}`;
}
