import React, { useEffect, useState } from 'react';
import './App.css';

function App() {
  const [url, setUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [source, setSource] = useState(null);
  const [copyStatus, setCopyStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pasteMode, setPasteMode] = useState(false);
  const [articleText, setArticleText] = useState('');

  useEffect(() => {
    if (!copyStatus) return;
    const timeout = window.setTimeout(() => setCopyStatus(''), 4000);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

  async function summarize(event) {
    event.preventDefault();
    setError('');
    setSummary('');
    setSource(null);
    setCopyStatus('');
    setLoading(true);
    try {
      const response = await fetch('/api/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pasteMode ? { text: articleText.trim() } : { url: url.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to summarize this article.');
      setSummary(data.summary);
      setSource(data.sourceUrl ? { url: data.sourceUrl, title: data.sourceTitle } : null);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus('Copied!');
    } catch {
      setCopyStatus('Could not copy. Select the summary text to copy it.');
    }
  }

  return (
    <div className="page">
      <header className="site-header">
        <div className="brand"><span className="brand-icon" aria-hidden="true">▤</span> News Brief</div>
        <span className="header-tag">AI READING TOOLS</span>
      </header>
      <main className="content">
        <div className="eyebrow"><span className="accent-line" /> ARTICLE TOOL</div>
        <h1>AI Article summarizer</h1>
        <p className="intro">Turn a news article into a clear, concise summary in seconds.</p>
        <section className="input-card">
          <form onSubmit={summarize}>
            {pasteMode ? <>
              <label htmlFor="article-text">Article text</label>
              <textarea id="article-text" required minLength={100} maxLength={100000}
                placeholder="Paste the article text here" value={articleText}
                onChange={e => setArticleText(e.target.value)} disabled={loading} />
            </> : <>
            <label htmlFor="article-url">Article URL</label>
            <div className="form-row">
              <input id="article-url" type="url" required placeholder="https://example.com/news/article"
                value={url} onChange={e => setUrl(e.target.value)} disabled={loading} />
              <button type="submit" disabled={loading || !url.trim()}>{loading ? 'Summarizing…' : 'Summarize article'}</button>
            </div>
            </>}
            {pasteMode && <div className="form-row">
              <button type="submit" disabled={loading || !articleText.trim()}>{loading ? 'Summarizing…' : 'Summarize article'}</button>
            </div>}
            <p className="hint">{pasteMode ? 'Paste the article if the website cannot be read.' : 'Public article and news category links are read through Jina Reader.'}</p>
            <button className="mode-switch" type="button" disabled={loading}
              onClick={() => { setPasteMode(!pasteMode); setError(''); }}>
              {pasteMode ? 'Use an article link instead' : 'Paste article text instead'}
            </button>
          </form>
        </section>
        {error && <p className="error" role="alert">{error}</p>}
        <section className="summary-card" aria-live="polite" aria-busy={loading}>
          <div className="summary-heading">
            <span className="summary-icon" aria-hidden="true">✦</span><h2>Summary</h2>
            {summary && <button type="button" className="copy-button" onClick={copySummary} aria-label="Copy summary" title="Copy summary">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="8" y="8" width="12" height="13" rx="2" />
                <path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" />
              </svg>
              Copy
            </button>}
          </div>
          {copyStatus && <p className="copy-status" role="status">{copyStatus}</p>}
          {source?.title && <h3 className="story-title">{source.title}</h3>}
          {loading ? <p className="placeholder">Reading and summarizing the article…</p>
            : summary ? <p className="summary-text">{summary}</p>
            : <p className="placeholder">Your article summary will appear here.</p>}
          {source && <p className="hint">Source: <a href={source.url} target="_blank" rel="noreferrer">Read the article</a></p>}
        </section>
      </main>
    </div>
  );
}

export default App;
