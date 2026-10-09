import useData from './useData'

const EMPTY = { updatedAt: null, articles: [] }

export default function useArticles() {
  const { data, loading, error } = useData('/data/articles.json', EMPTY)
  return { articles: data.articles || [], updatedAt: data.updatedAt, loading, error }
}
