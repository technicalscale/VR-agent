import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import ReactMarkdown from 'react-markdown'

export default function ArticlePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { assessmentCompleted } = useAuth()
  const [article, setArticle] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchArticle()
  }, [id])

  async function fetchArticle() {
    const { data } = await supabase
      .from('articles')
      .select('*')
      .eq('id', id)
      .single()
    setArticle(data)
    setLoading(false)
  }

  if (loading) {
    return <div className="page-content"><div className="skeleton-card" style={{ height: 300 }} /></div>
  }

  if (!article) {
    return <div className="page-content"><p>Το άρθρο δεν βρέθηκε.</p></div>
  }

  return (
    <div className="page-content article-page">
      <button className="back-btn" onClick={() => navigate(-1)}>← Πίσω</button>

      <span className="category-badge">{article.category}</span>
      <h1>{article.title}</h1>
      <span className="article-date">
        {new Date(article.created_at).toLocaleDateString('el-GR')}
      </span>

      {article.image_url && (
        <img src={article.image_url} alt="" className="article-hero-img" loading="lazy" />
      )}

      <div className="article-body">
        <ReactMarkdown>{article.body}</ReactMarkdown>
      </div>

      {!assessmentCompleted && (
        <div className="article-cta">
          <p>📊 Συμπλήρωσε το προφίλ σου για να λαμβάνεις ειδοποιήσεις.</p>
          <button className="btn btn-primary" onClick={() => navigate('/assessment')}>
            Ξεκίνα την Αξιολόγηση →
          </button>
        </div>
      )}
    </div>
  )
}
