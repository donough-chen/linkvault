import hljs from 'highlight.js/lib/common';

/** 扩展名/别名 → highlight.js 语言名。 */
const LANG_ALIASES: Record<string, string> = {
	js: 'javascript',
	mjs: 'javascript',
	cjs: 'javascript',
	jsx: 'javascript',
	ts: 'typescript',
	tsx: 'typescript',
	md: 'markdown',
	markdown: 'markdown',
	txt: 'plaintext',
	text: 'plaintext',
};

function resolve(lang?: string): string | undefined {
	if (!lang) return undefined;
	const key = lang.toLowerCase();
	return LANG_ALIASES[key] ?? key;
}

/**
 * 用 highlight.js 高亮代码，返回已转义的安全 HTML。
 * 语言不支持时回退到自动检测。
 */
export function highlightCode(code: string, language?: string): string {
	const lang = resolve(language);
	if (lang && hljs.getLanguage(lang)) {
		try {
			return hljs.highlight(code, { language: lang }).value;
		} catch {
			// 忽略单次高亮异常，回退自动检测
		}
	}
	return hljs.highlightAuto(code).value;
}
