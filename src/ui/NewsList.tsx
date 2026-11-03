import type { NewsItem } from '../sim/types';

const KIND_LABEL: Record<NewsItem['kind'], string> = {
  event: 'News',
  rumour: 'Rumour',
  report: 'City notes',
  scandal: 'Scandal',
};

export function NewsList({ items, empty }: { items: NewsItem[]; empty: string }) {
  if (items.length === 0) return <p className="quiet">{empty}</p>;
  return (
    <ul className="news-list">
      {items.map((item, i) => (
        <li key={`${item.year}-${item.month}-${i}`} className={`news-item ${item.kind}`}>
          <span className="news-kind">{KIND_LABEL[item.kind]}</span>
          <span className="news-text">{item.headline}</span>
          {item.agentView && (
            <span className={`agent ${item.agentView}`}>
              Your agent thinks this {item.agentView === 'credible' ? 'is credible' : 'is doubtful'}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
