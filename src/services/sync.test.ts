import { describe, expect, it } from 'vitest';
import { decideSync } from './sync';

describe('同步三方比对决策', () => {
	it('首次同步：远端有数据、本地空 → pull', () => {
		expect(decideSync({ dirty: false, snapshotUpdatedAt: null, remoteUpdatedAt: 't1', localHasData: false, remoteHasData: true })).toBe('pull');
	});

	it('首次同步：本地有数据、远端空 → push', () => {
		expect(decideSync({ dirty: false, snapshotUpdatedAt: null, remoteUpdatedAt: 't1', localHasData: true, remoteHasData: false })).toBe('push');
	});

	it('首次同步：双方都有数据 → conflict', () => {
		expect(decideSync({ dirty: false, snapshotUpdatedAt: null, remoteUpdatedAt: 't1', localHasData: true, remoteHasData: true })).toBe('conflict');
	});

	it('首次同步：都空 → up-to-date', () => {
		expect(decideSync({ dirty: false, snapshotUpdatedAt: null, remoteUpdatedAt: 't1', localHasData: false, remoteHasData: false })).toBe('up-to-date');
	});

	it('远端未变 + 本地 dirty → push', () => {
		expect(decideSync({ dirty: true, snapshotUpdatedAt: 't1', remoteUpdatedAt: 't1', localHasData: true, remoteHasData: true })).toBe('push');
	});

	it('远端未变 + 本地无修改 → up-to-date', () => {
		expect(decideSync({ dirty: false, snapshotUpdatedAt: 't1', remoteUpdatedAt: 't1', localHasData: true, remoteHasData: true })).toBe('up-to-date');
	});

	it('远端已变 + 本地无修改 → pull', () => {
		expect(decideSync({ dirty: false, snapshotUpdatedAt: 't1', remoteUpdatedAt: 't2', localHasData: true, remoteHasData: true })).toBe('pull');
	});

	it('远端已变 + 本地 dirty → conflict', () => {
		expect(decideSync({ dirty: true, snapshotUpdatedAt: 't1', remoteUpdatedAt: 't2', localHasData: true, remoteHasData: true })).toBe('conflict');
	});
});
