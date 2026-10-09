import ArticleCard from './ArticleCard'
import './ArticleGrid.css'

export default function ArticleGrid({ articles, compact = false }) {
  return (
    <div className={`article-grid ${compact ? 'article-grid--compact' : ''}`}>
      {articles.map((article) => (
        <ArticleCard key={article.id} article={article} />
      ))}
    </div>
  )
}
