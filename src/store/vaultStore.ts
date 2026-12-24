import { create } from 'zustand';
import type { FileItem, ImageItem, Vault } from '../models/vault';
import { emptyVault } from '../models/vault';
import { readDraft, saveLocal } from '../services/storage';
import { DEFAULT_VAULT_ID, draftKey, readVaults } from '../services/vaults';
import {
	addFile as opAddFile,
	addFiles as opAddFiles,
	addImage as opAddImage,
	addImages as opAddImages,
	addImageCategory as opAddCategory,
	addTagFiles as opAddTagFiles,
	addTagImages as opAddTagImages,
	duplicateFile as opDuplicateFile,
	duplicateImage as opDuplicateImage,
	fillImageMeta as opFillImageMeta,
	moveFiles as opMoveFiles,
	moveImages as opMoveImages,
	patchFile as opPatchFile,
	patchImage as opPatchImage,
	patchImageCategory as opPatchCategory,
	patchSettings as opPatchSettings,
	removeFiles,
	removeImageCategory as opRemoveCategory,
	removeImages,
	reorderFiles as opReorderFiles,
	reorderImages as opReorderImages,
	setFavoriteFiles as opSetFavoriteFiles,
	setFavoriteImages as opSetFavoriteImages,
	toggleFavorite,
	toggleFileFavorite,
	touch,
	type CategoryDeleteStrategy,
	type FileInput,
	type ImageInput,
} from '../models/mutations';

type Disk = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function disk(): Disk | null {
	return typeof localStorage === 'undefined' ? null : localStorage;
}

function activeVaultIdFromDisk(): string {
	const d = disk();
	if (!d) return DEFAULT_VAULT_ID;
	try {
		return readVaults(d).activeId ?? DEFAULT_VAULT_ID;
	} catch {
		return DEFAULT_VAULT_ID;
	}
}

function loadInitial(): { vault: Vault; dirty: boolean; loadFailed: boolean; activeVaultId: string } {
	const d = disk();
	const activeVaultId = activeVaultIdFromDisk();
	if (!d) return { vault: emptyVault(), dirty: false, loadFailed: false, activeVaultId };
	try {
		const draft = readDraft(d, draftKey(activeVaultId));
		return { vault: draft.vault, dirty: draft.dirty, loadFailed: false, activeVaultId };
	} catch {
		return { vault: emptyVault(), dirty: false, loadFailed: true, activeVaultId };
	}
}

interface UndoEntry {
	images?: ImageItem[];
	files?: FileItem[];
}

interface VaultState {
	vault: Vault;
	dirty: boolean;
	loadFailed: boolean;
	lastDeleted: UndoEntry | null;
	activeVaultId: string;

	addImage(input: ImageInput): void;
	addImages(inputs: ImageInput[]): void;
	updateImage(id: string, patch: Partial<ImageInput>): void;
	fillImageMeta(id: string, patch: { width?: number; height?: number; format?: string }): void;
	duplicateImage(id: string): void;
	deleteImage(id: string): void;
	toggleFavorite(id: string): void;
	deleteImages(ids: string[]): void;
	moveImages(ids: string[], category: string): void;
	addTagImages(ids: string[], tag: string): void;
	setFavoriteImages(ids: string[], value: boolean): void;
	reorderImages(activeId: string, overId: string): void;

	addFile(input: FileInput): void;
	addFiles(inputs: FileInput[]): void;
	updateFile(id: string, patch: Partial<FileInput>): void;
	duplicateFile(id: string): void;
	deleteFile(id: string): void;
	toggleFileFavorite(id: string): void;
	deleteFiles(ids: string[]): void;
	moveFiles(ids: string[], category: string): void;
	addTagFiles(ids: string[], tag: string): void;
	setFavoriteFiles(ids: string[], value: boolean): void;
	reorderFiles(activeId: string, overId: string): void;

	undoDelete(): void;
	clearUndo(): void;

	addCategory(name: string, color: string, icon?: string): void;
	updateCategory(id: string, patch: { name?: string; color?: string; icon?: string }): void;
	deleteCategory(id: string, strategy: CategoryDeleteStrategy, targetId?: string): void;

	importVault(vault: Vault): void;
	updateSettings(patch: Partial<Vault['settings']>): void;
	markSynced(): void;
	switchVault(id: string): void;
}

const initial = loadInitial();

export const useVaultStore = create<VaultState>((set, get) => {
	function commit(vault: Vault): Pick<VaultState, 'vault' | 'dirty' | 'lastDeleted'> {
		const d = disk();
		if (d) saveLocal(d, vault, draftKey(get().activeVaultId));
		return { vault, dirty: true, lastDeleted: null };
	}

	return {
		vault: initial.vault,
		dirty: initial.dirty,
		loadFailed: initial.loadFailed,
		lastDeleted: null,
		activeVaultId: initial.activeVaultId,

		addImage: (input) => {
			const { vault } = opAddImage(get().vault, input);
			set(commit(vault));
		},

		addImages: (inputs) => {
			const { vault } = opAddImages(get().vault, inputs);
			set(commit(vault));
		},

		updateImage: (id, patch) => {
			set(commit(opPatchImage(get().vault, id, patch)));
		},

		fillImageMeta: (id, patch) => {
			set(commit(opFillImageMeta(get().vault, id, patch)));
		},

		duplicateImage: (id) => {
			set(commit(opDuplicateImage(get().vault, id)));
		},

		deleteImage: (id) => {
			const { vault, removed } = removeImages(get().vault, [id]);
			set({ ...commit(vault), lastDeleted: { images: removed } });
		},

		toggleFavorite: (id) => {
			set(commit(toggleFavorite(get().vault, id)));
		},

		deleteImages: (ids) => {
			const { vault, removed } = removeImages(get().vault, ids);
			set({ ...commit(vault), lastDeleted: { images: removed } });
		},

		moveImages: (ids, category) => set(commit(opMoveImages(get().vault, ids, category))),

		addTagImages: (ids, tag) => set(commit(opAddTagImages(get().vault, ids, tag))),

		setFavoriteImages: (ids, value) => set(commit(opSetFavoriteImages(get().vault, ids, value))),

		reorderImages: (activeId, overId) => set(commit(opReorderImages(get().vault, activeId, overId))),

		addFile: (input) => {
			const { vault } = opAddFile(get().vault, input);
			set(commit(vault));
		},

		addFiles: (inputs) => {
			const { vault } = opAddFiles(get().vault, inputs);
			set(commit(vault));
		},

		updateFile: (id, patch) => {
			set(commit(opPatchFile(get().vault, id, patch)));
		},

		duplicateFile: (id) => {
			set(commit(opDuplicateFile(get().vault, id)));
		},

		deleteFile: (id) => {
			const { vault, removed } = removeFiles(get().vault, [id]);
			set({ ...commit(vault), lastDeleted: { files: removed } });
		},

		toggleFileFavorite: (id) => {
			set(commit(toggleFileFavorite(get().vault, id)));
		},

		deleteFiles: (ids) => {
			const { vault, removed } = removeFiles(get().vault, ids);
			set({ ...commit(vault), lastDeleted: { files: removed } });
		},

		moveFiles: (ids, category) => set(commit(opMoveFiles(get().vault, ids, category))),

		addTagFiles: (ids, tag) => set(commit(opAddTagFiles(get().vault, ids, tag))),

		setFavoriteFiles: (ids, value) => set(commit(opSetFavoriteFiles(get().vault, ids, value))),

		reorderFiles: (activeId, overId) => set(commit(opReorderFiles(get().vault, activeId, overId))),

		undoDelete: () => {
			const entry = get().lastDeleted;
			if (!entry) return;
			const cur = get().vault;
			const restored: Vault = {
				...cur,
				images: entry.images ? [...entry.images, ...cur.images] : cur.images,
				files: entry.files ? [...entry.files, ...cur.files] : cur.files,
			};
			set({ ...commit(touch(restored)), lastDeleted: null });
		},

		clearUndo: () => set({ lastDeleted: null }),

		addCategory: (name, color, icon) => {
			const { vault } = opAddCategory(get().vault, name, color, icon);
			set(commit(vault));
		},

		updateCategory: (id, patch) => {
			set(commit(opPatchCategory(get().vault, id, patch)));
		},

		deleteCategory: (id, strategy, targetId) => {
			const { vault } = opRemoveCategory(get().vault, id, strategy, targetId);
			set(commit(vault));
		},

		importVault: (vault) => {
			set(commit(vault));
		},

		updateSettings: (patch) => {
			set(commit(opPatchSettings(get().vault, patch)));
		},

		markSynced: () => {
			const d = disk();
			if (d) d.setItem(draftKey(get().activeVaultId), JSON.stringify({ vault: get().vault, dirty: false }));
			set({ dirty: false });
		},

		switchVault: (id) => {
			const d = disk();
			if (!d) return;
			try {
				const draft = readDraft(d, draftKey(id));
				set({ vault: draft.vault, dirty: draft.dirty, loadFailed: false, lastDeleted: null, activeVaultId: id });
			} catch {
				set({ vault: emptyVault(), dirty: false, loadFailed: true, lastDeleted: null, activeVaultId: id });
			}
		},
	};
});

export function selectDuplicateUrl(url: string): ImageItem | undefined {
	const trimmed = url.trim();
	return useVaultStore.getState().vault.images.find((i) => i.url === trimmed);
}

export function selectDuplicateFileUrl(url: string): FileItem | undefined {
	const trimmed = url.trim();
	return useVaultStore.getState().vault.files.find((f) => f.url === trimmed);
}
