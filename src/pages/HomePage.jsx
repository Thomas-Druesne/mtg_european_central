import Hero from '../components/Hero'
import ArticleSection from '../components/ArticleSection'
import MetagameSection from '../components/MetagameSection'
import SpoilerSection from '../components/SpoilerSection'

export default function HomePage() {
  return (
    <>
      <Hero />
      <SpoilerSection />
      <ArticleSection />
      <MetagameSection />
    </>
  )
}
