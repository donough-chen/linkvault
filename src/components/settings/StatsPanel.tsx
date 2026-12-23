import { useMemo } from 'react';
import { useT } from '../../i18n';
import { useVaultStore } from '../../store/vaultStore';
import { computeStats } from '../../services/stats';
import { formatBytes } from '../../utils/format';

/** 数据统计：数量、收藏、总大小与分类分布。 */
export function StatsPanel() {
	const { t } = useT();
	const vault = useVaultStore((s) => s.vault);
	const stats = useMemo(() => computeStats(vault), [vault]);
	const favoriteTotal = stats.favoriteImages + stats.favoriteFiles;
	const missing = stats.imageSizeMissing + stats.fileSizeMissing;

	return (
		<section className='settings-section'>
			<h3>{t('dataStats')}</h3>
			<div className='stats'>
				<div className='stats-grid'>
					<div className='stat'>
						<b>{stats.images}</b>
						<span>{t('statImages')}</span>
					</div>
					<div className='stat'>
						<b>{stats.files}</b>
						<span>{t('statFiles')}</span>
					</div>
					<div className='stat'>
						<b>{favoriteTotal}</b>
						<span>{t('statFavorites')}</span>
					</div>
					<div className='stat'>
						<b>{formatBytes(stats.totalSize)}</b>
						<span>{t('statTotalSize')}</span>
					</div>
				</div>

				{stats.imageCategories.length > 0 && (
					<div className='stats-block'>
						<div className='stats-block-title'>{t('statImageCategories')}</div>
						{stats.imageCategories.map((c) => (
							<div key={c.id} className='stats-row'>
								<span className='stats-row-name'>{c.name}</span>
								<span className='stats-row-count'>{c.count}</span>
								<span className='stats-row-size'>{c.size ? formatBytes(c.size) : '—'}</span>
							</div>
						))}
					</div>
				)}

				{stats.fileCategories.length > 0 && (
					<div className='stats-block'>
						<div className='stats-block-title'>{t('statFileCategories')}</div>
						{stats.fileCategories.map((c) => (
							<div key={c.id} className='stats-row'>
								<span className='stats-row-name'>{c.name}</span>
								<span className='stats-row-count'>{c.count}</span>
								<span className='stats-row-size'>{c.size ? formatBytes(c.size) : '—'}</span>
							</div>
						))}
					</div>
				)}

				{missing > 0 && <p className='settings-hint'>{missing} {t('statMissing')}</p>}
			</div>
		</section>
	);
}
