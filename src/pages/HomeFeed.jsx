import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'

export default function HomeFeed() {
  const { user, profile, assessmentCompleted } = useAuth()
  const navigate = useNavigate()
  const [articles, setArticles] = useState([])
  const [polls, setPolls] = useState([])
  const [votes, setVotes] = useState({})
  const [pollResults, setPollResults] = useState({})
  const [bannerDismissed, setBannerDismissed] = useState(
    sessionStorage.getItem('banner_dismissed') === 'true'
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFeed()
  }, [user])

  async function fetchFeed() {
    const [articlesRes, pollsRes, votesRes] = await Promise.all([
      supabase.from('articles').select('*').eq('published', true).order('created_at', { ascending: false }),
      supabase.from('polls').select('*').eq('active', true).order('created_at', { ascending: false }),
      supabase.from('poll_votes').select('*').eq('user_id', user.id),
    ])

    setArticles(articlesRes.data || [])
    setPolls(pollsRes.data || [])

    // Map votes by poll_id
    const voteMap = {}
    ;(votesRes.data || []).forEach(v => { voteMap[v.poll_id] = v.selected_option })
    setVotes(voteMap)

    // Fetch results for voted polls
    for (const v of (votesRes.data || [])) {
      await fetchPollResults(v.poll_id)
    }

    setLoading(false)
  }

  async function fetchPollResults(pollId) {
    const { data } = await supabase
      .from('poll_votes')
      .select('selected_option')
      .eq('poll_id', pollId)

    if (data) {
      const counts = {}
      data.forEach(v => {
        counts[v.selected_option] = (counts[v.selected_option] || 0) + 1
      })
      setPollResults(prev => ({ ...prev, [pollId]: { counts, total: data.length } }))
    }
  }

  async function handleVote(pollId, optionIndex) {
    if (votes[pollId] !== undefined) return

    const { error } = await supabase.from('poll_votes').insert({
      poll_id: pollId,
      user_id: user.id,
      selected_option: optionIndex,
    })

    if (!error) {
      setVotes(prev => ({ ...prev, [pollId]: optionIndex }))
      await fetchPollResults(pollId)
    }
  }

  function dismissBanner() {
    setBannerDismissed(true)
    sessionStorage.setItem('banner_dismissed', 'true')
  }

  // Interleave articles and polls chronologically, insert assessment CTA every 3-4 items
  function buildFeed() {
    const items = [
      ...articles.map(a => ({ ...a, _type: 'article', _date: a.created_at })),
      ...polls.map(p => ({ ...p, _type: 'poll', _date: p.created_at })),
    ].sort((a, b) => new Date(b._date) - new Date(a._date))

    const feed = []
    let count = 0
    for (const item of items) {
      feed.push(item)
      count++
      if (!assessmentCompleted && count % 3 === 0) {
        feed.push({ _type: 'cta', _date: item._date, id: `cta-${count}` })
      }
    }
    return feed
  }

  if (loading) {
    return (
      <div className="page-content">
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
      </div>
    )
  }

  const feed = buildFeed()

  return (
    <div className="page-content">
      {/* Assessment Banner */}
      {!assessmentCompleted && !bannerDismissed && (
        <div className="assessment-banner">
          <div className="banner-content">
            <p>📊 Συμπλήρωσε την Αξιολόγησή σου για να μάθεις πόσο πρέπει να πληρώνεσαι</p>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/assessment')}>
              Ξεκίνα →
            </button>
          </div>
          <button className="banner-dismiss" onClick={dismissBanner}>✕</button>
        </div>
      )}

      {feed.map((item) => {
        if (item._type === 'article') {
          return (
            <div key={item.id} className="feed-card article-card" onClick={() => navigate(`/article/${item.id}`)}>
              {item.image_url && <img src={item.image_url} alt="" className="article-thumb" loading="lazy" />}
              <div className="article-card-body">
                <span className="category-badge">{item.category}</span>
                <h3>{item.title}</h3>
                <p className="article-excerpt">{item.excerpt}</p>
                <span className="article-date">
                  {new Date(item.created_at).toLocaleDateString('el-GR')}
                </span>
              </div>
            </div>
          )
        }

        if (item._type === 'poll') {
          const hasVoted = votes[item.id] !== undefined
          const results = pollResults[item.id]
          const options = item.options || []

          return (
            <div key={item.id} className="feed-card poll-card">
              <p className="poll-question">{item.question}</p>

              {!hasVoted ? (
                <div className="poll-options">
                  {options.map((opt, i) => (
                    <button
                      key={i}
                      className="poll-option-btn"
                      onClick={() => handleVote(item.id, i)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : !assessmentCompleted ? (
                <div className="poll-locked-results">
                  <p>🔒 Συμπλήρωσε την Αξιολόγηση για να δεις τα αποτελέσματα</p>
                  <button className="btn btn-primary btn-sm" onClick={() => navigate('/assessment')}>
                    Συμπλήρωσε →
                  </button>
                </div>
              ) : results ? (
                <div className="poll-results">
                  {options.map((opt, i) => {
                    const count = results.counts[i] || 0
                    const pct = results.total > 0 ? Math.round((count / results.total) * 100) : 0
                    const isUserChoice = votes[item.id] === i
                    return (
                      <div key={i} className={`poll-result-bar ${isUserChoice ? 'user-choice' : ''}`}>
                        <div className="poll-result-fill" style={{ width: `${pct}%` }} />
                        <span className="poll-result-label">{opt}</span>
                        <span className="poll-result-pct">{pct}% ({count})</span>
                      </div>
                    )
                  })}
                  <p className="poll-total">Σύνολο ψήφων: {results.total}</p>
                </div>
              ) : null}
            </div>
          )
        }

        if (item._type === 'cta') {
          return (
            <div key={item.id} className="feed-card cta-card" onClick={() => navigate('/assessment')}>
              <p className="cta-title">📊 Συμπλήρωσε την Αξιολόγησή σου</p>
              <p className="cta-desc">
                Μάθε πόσο πληρώνουν οι εργοδότες για άτομα σαν εσένα και ειδοποιήσου για ευκαιρίες κοντά σου
              </p>
              <div className="progress-bar-mini">
                <div className="progress-fill" style={{ width: `${profile?.profile_completion_pct || 10}%` }} />
              </div>
              <span className="cta-link">Συνέχισε →</span>
            </div>
          )
        }

        return null
      })}

      {feed.length === 0 && (
        <div className="empty-state">
          <p>Δεν υπάρχει περιεχόμενο ακόμα. Επέστρεψε σύντομα!</p>
        </div>
      )}
    </div>
  )
}
