import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download } from 'lucide-react';
import { copyText } from '../../utils/clipboard';
import { useToastStore } from '../../store/toastStore';
import { Modal } from './Modal';

interface QrCodeModalProps {
	url: string;
	name: string;
	onClose: () => void;
}

/** 生成链接二维码，便于手机扫码打开。 */
export function QrCodeModal({ url, name, onClose }: QrCodeModalProps) {
	const show = useToastStore((s) => s.show);
	const [dataUrl, setDataUrl] = useState('');
	const [error, setError] = useState('');

	useEffect(() => {
		let alive = true;
		setDataUrl('');
		setError('');
		QRCode.toDataURL(url, { width: 512, margin: 2, errorCorrectionLevel: 'M' })
			.then((u) => {
				if (alive) setDataUrl(u);
			})
			.catch((e: unknown) => {
				if (alive) setError(e instanceof Error ? e.message : '二维码生成失败');
			});
		return () => {
			alive = false;
		};
	}, [url]);

	async function copy() {
		const ok = await copyText(url);
		show(ok ? '已复制链接' : '复制失败');
	}

	function download() {
		if (!dataUrl) return;
		const a = document.createElement('a');
		a.href = dataUrl;
		a.download = `${name || 'qrcode'}.png`;
		a.click();
	}

	return (
		<Modal title='二维码' onClose={onClose}>
			<div className='qrcode'>
				{dataUrl ? (
					<img src={dataUrl} alt={`二维码：${name}`} className='qrcode-img' />
				) : error ? (
					<p className='form-warn' role='alert'>
						{error}
					</p>
				) : (
					<div className='skeleton qrcode-skeleton' aria-label='正在生成' />
				)}
				<p className='qrcode-name'>{name}</p>
				<p className='qrcode-url' title={url}>
					{url}
				</p>
				<footer className='confirm-actions'>
					<button type='button' className='btn' onClick={copy}>
						<Copy size={15} /> 复制链接
					</button>
					<button type='button' className='btn btn--primary' onClick={download} disabled={!dataUrl}>
						<Download size={15} /> 下载图片
					</button>
				</footer>
			</div>
		</Modal>
	);
}
