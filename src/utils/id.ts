const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

/** 基于 crypto.getRandomValues 的短随机串，避免引入额外依赖。 */
function randomSuffix(length: number): string {
	const bytes = new Uint8Array(length);
	crypto.getRandomValues(bytes);
	return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

export function newImageId(): string {
	return `img_${randomSuffix(10)}`;
}

export function newFileId(): string {
	return `file_${randomSuffix(10)}`;
}

export function newCategoryId(): string {
	return `cat_${randomSuffix(8)}`;
}
