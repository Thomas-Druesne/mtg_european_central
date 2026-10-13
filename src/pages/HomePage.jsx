import Hero from '../components/Hero'
import ArticleSection from '../components/ArticleSection'
import MetagameSection from '../components/MetagameSection'
import MyDecksSection from '../components/MyDecksSection'
import SpoilerSection from '../components/SpoilerSection'

export default function HomePage() {
  return (
    <>
      <Hero />
      <MyDecksSection />
      <SpoilerSection />
      <ArticleSection />
      <MetagameSection />
    </>
  )
}
