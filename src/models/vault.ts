import { z } from 'zod';

const text = z.string().min(1);
const utc = z.string().datetime();
const count = z.number().int().nonnegative();
const mode = z.enum(['external', 'preview']);

function isWebUrl(value: string): boolean {
	try {
		const u = new URL(value);
		return /^https?:\/\//i.test(value) && ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password;
	} catch {
		return false;
	}
}

const webUrl = z.string().refine(isWebUrl, '需要 HTTP(S) 链接，且不能包含账号密码');
const imageUrl = z
	.string()
	.refine((v) => isWebUrl(v) || /^data:image\/(?:png|jpe?g|webp|gif|avif|bmp|x-icon|svg\+xml)(?:;[^,]*)?,/i.test(v), '需要 HTTP(S) 图片链接或 data:image 链接');

const category = z
	.object({
		id: text,
		name: text,
		color: z
			.string()
			.regex(/^#[0-9a-f]{6}$/i)
			.optional(),
		icon: z.string().optional(),
		order: count.optional(),
	})
	.passthrough();

const item = z
	.object({
		name: text,
		category: text,
		format: z.string().optional(),
		size: count.nullable().optional(),
		tags: z.array(z.string()).optional(),
		note: z.string().optional(),
		favorite: z.boolean().optional(),
		order: count.optional(),
		createdAt: utc,
		updatedAt: utc,
	})
	.passthrough();

const image = item.extend({
	id: z.string().regex(/^img_.+/),
	url: imageUrl,
	width: count.nullable().optional(),
	height: count.nullable().optional(),
});

const file = item.extend({
	id: z.string().regex(/^file_.+/),
	url: webUrl,
	openMode: mode,
});

const builtins = [
	['html', 'HTML'],
	['js', 'JS'],
	['css', 'CSS'],
	['json', 'JSON'],
	['txt', 'TXT'],
	['md', 'Markdown'],
	['pdf', 'PDF'],
	['csv', 'CSV'],
	['video', '视频'],
	['audio', '音频'],
] as const;

export const vaultSchema = z
	.object({
		schemaVersion: z.literal(1),
		meta: z
			.object({
				app: z.literal('LinkVault'),
				createdAt: utc,
				updatedAt: utc,
				device: z.string(),
				revision: count,
			})
			.passthrough(),
		settings: z
			.object({
				defaultImageCategory: text,
				autoSync: z.boolean(),
				theme: z.enum(['light', 'dark', 'auto']),
				lang: z.enum(['zh', 'en']).optional(),
			})
			.passthrough(),
		imageCategories: z.array(category),
		fileCategories: z.array(
			category.extend({
				builtin: z.boolean(),
				hidden: z.boolean().optional(),
				openMode: mode.optional(),
			}),
		),
		images: z.array(image),
		files: z.array(file),
	})
	.passthrough()
	.superRefine((v, ctx) => {
		const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });

		for (const key of ['imageCategories', 'fileCategories', 'images', 'files'] as const) {
			const ids = new Set<string>();
			v[key].forEach(({ id }, i) => {
				if (ids.has(id)) issue([key, i, 'id'], `重复 ID：${id}`);
				ids.add(id);
			});
		}

		const imageIds = new Set(v.imageCategories.map((c) => c.id));
		const fileIds = new Set(v.fileCategories.map((c) => c.id));
		if (!imageIds.has(v.settings.defaultImageCategory)) {
			issue(['settings', 'defaultImageCategory'], '默认图片分类不存在');
		}
		for (const [id] of builtins) {
			if (!v.fileCategories.some((c) => c.id === id && c.builtin)) {
				issue(['fileCategories'], `缺少内置文件分类：${id}`);
			}
		}
		v.images.forEach((i, n) => {
			if (!imageIds.has(i.category)) issue(['images', n, 'category'], '图片分类不存在');
		});
		v.files.forEach((f, n) => {
			if (!fileIds.has(f.category)) issue(['files', n, 'category'], '文件分类不存在');
		});
	});

export type Vault = z.infer<typeof vaultSchema>;
export type ImageItem = Vault['images'][number];
export type FileItem = Vault['files'][number];
export type ImageCategory = Vault['imageCategories'][number];
export type FileCategory = Vault['fileCategories'][number];

export function emptyVault(): Vault {
	const now = new Date().toISOString();
	return {
		schemaVersion: 1,
		meta: {
			app: 'LinkVault',
			createdAt: now,
			updatedAt: now,
			device: 'Browser',
			revision: 0,
		},
		settings: {
			defaultImageCategory: 'uncategorized',
			autoSync: false,
			theme: 'auto',
			lang: 'zh',
		},
		imageCategories: [{ id: 'uncategorized', name: '未分类', color: '#B0B7C3', order: 0 }],
		fileCategories: builtins.map(([id, name], order) => ({
			id,
			name,
			order,
			builtin: true,
		})),
		images: [],
		files: [],
	};
}

export function parseVault(raw: string): Vault {
	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch {
		throw new Error('不是合法 JSON。请检查文件是否包含注释或尾随逗号。');
	}

	const result = vaultSchema.safeParse(data);
	if (!result.success) {
		const first = result.error.issues[0];
		throw new Error(`数据不符合 LinkVault v1：${first.path.join('.')} · ${first.message}`);
	}
	return result.data;
}
