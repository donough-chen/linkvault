/** 分类柔和色板，用于胶囊标签与卡片角标（与需求 9.2 一致）。 */
export const CATEGORY_COLORS = ['#7C9CF5', '#F5A97C', '#8BD3A8', '#E58FB8', '#B79CF5', '#F2C97D', '#7FD3D8', '#B0B7C3'] as const;

/** 取色板中的下一个颜色（用于点击循环换色）。 */
export function nextColor(current?: string): string {
	const idx = CATEGORY_COLORS.indexOf(current as (typeof CATEGORY_COLORS)[number]);
	return CATEGORY_COLORS[(idx + 1) % CATEGORY_COLORS.length];
}
