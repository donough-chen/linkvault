import { Bookmark, Camera, Code, File, Folder, Globe, Heart, Image, Link2, Music, Palette, Star, Tag, Video } from 'lucide-react';

/** 分类可选的预设图标名（存字符串，向后兼容可选字段）。 */
export const CATEGORY_ICONS = [
	'image',
	'video',
	'music',
	'file',
	'folder',
	'star',
	'heart',
	'bookmark',
	'link',
	'globe',
	'palette',
	'code',
	'camera',
	'tag',
] as const;

export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

const ICON_MAP: Record<CategoryIcon, typeof Image> = {
	image: Image,
	video: Video,
	music: Music,
	file: File,
	folder: Folder,
	star: Star,
	heart: Heart,
	bookmark: Bookmark,
	link: Link2,
	globe: Globe,
	palette: Palette,
	code: Code,
	camera: Camera,
	tag: Tag,
};

/** 渲染分类图标；未知名回退到 Tag。 */
export function categoryIcon(name: string | undefined, size = 14) {
	const Comp = (name && name in ICON_MAP ? ICON_MAP[name as CategoryIcon] : Tag) as typeof Image;
	return <Comp size={size} />;
}

/** 取图标列表中的下一个（点击循环）。 */
export function nextIcon(current?: string): CategoryIcon {
	const idx = CATEGORY_ICONS.indexOf(current as CategoryIcon);
	return CATEGORY_ICONS[(idx + 1) % CATEGORY_ICONS.length];
}
