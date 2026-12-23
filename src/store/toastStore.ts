import { create } from 'zustand';

export interface ToastMessage {
	id: number;
	text: string;
	undo?: boolean;
}

interface ToastState {
	current: ToastMessage | null;
	show(text: string, opts?: { undo?: boolean }): void;
	dismiss(): void;
}

let seq = 0;

export const useToastStore = create<ToastState>((set) => ({
	current: null,
	show: (text, opts) => set({ current: { id: ++seq, text, undo: opts?.undo } }),
	dismiss: () => set({ current: null }),
}));
