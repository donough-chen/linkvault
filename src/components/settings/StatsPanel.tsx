import { useMemo } from 'react';
import { useVaultStore } from '../../store/vaultStore';
import { computeStats } from '../../services/stats';
import { formatBytes } from '../../utils/format';

/** 数据统计：数量、收藏、总大小与分类分布。 */
export function StatsPanel() {
	const vault = useVaultStore((s) => s.vault);
	const stats = useMemo(() => computeStats(vault), [vault]);
	const favoriteTotal = stats.favoriteImages + stats.favoriteFiles;
	const missing = stats.imageSizeMissing + stats.fileSizeMissing;

	return (
		<section className='settings-section'>
			<h3>数据统计</h3>
			<div className='stats'>
				<div className='stats-grid'>
					<div className='stat'>
						<b>{stats.images}</b>
						<span>图片</span>
					</div>
					<div className='stat'>
						<b>{stats.files}</b>
						<span>文件</span>
					</div>
					<div className='stat'>
						<b>{favoriteTotal}</b>
						<span>收藏</span>
					</div>
					<div className='stat'>
						<b>{formatBytes(stats.totalSize)}</b>
						<span>总大小</span>
					</div>
				</div>

				{stats.imageCategories.length > 0 && (
					<div className='stats-block'>
						<div className='stats-block-title'>图片分类分布</div>
						{stats.imageCategories.map((c) => (
							<div key={c.id} className='stats-row'>
								<span className='stats-row-name'>{c.name}</span>
								<span className='stats-row-count'>{c.count} 张</span>
								<span className='stats-row-size'>{c.size ? formatBytes(c.size) : '—'}</span>
							</div>
						))}
					</div>
				)}

				{stats.fileCategories.length > 0 && (
					<div className='stats-block'>
						<div className='stats-block-title'>文件分类分布</div>
						{stats.fileCategories.map((c) => (
							<div key={c.id} className='stats-row'>
								<span className='stats-row-name'>{c.name}</span>
								<span className='stats-row-count'>{c.count} 个</span>
								<span className='stats-row-size'>{c.size ? formatBytes(c.size) : '—'}</span>
							</div>
						))}
					</div>
				)}

				{missing > 0 && <p className='settings-hint'>{missing} 个条目缺少体积信息，总大小未计入它们。</p>}
			</div>
		</section>
	);
}
