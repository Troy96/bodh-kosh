import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ingestText, type SourceMeta, type EnrichedHighlight } from '../api.js';

type SourceType = SourceMeta['sourceType'];
type Status = 'idle' | 'submitting' | 'success' | 'error';

const SOURCE_TYPES: SourceType[] = ['Book', 'Magazine', 'Article', 'Post'];

export default function CaptureText() {
  const navigate = useNavigate();

  const [text, setText] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [url, setUrl] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('Article');
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<EnrichedHighlight | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !title.trim()) return;

    setStatus('submitting');
    setErrorMsg('');

    try {
      const data = await ingestText({
        text: text.trim(),
        title: title.trim() || undefined,
        author: author.trim() || undefined,
        url: url.trim() || undefined,
        sourceType,
      });
      setResult(data.highlight);
      setStatus('success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unknown error');
      setStatus('error');
    }
  }

  const s = styles;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <button style={s.back} onClick={() => navigate('/')}>← Back</button>
        <h2 style={s.title}>Paste Text Highlight</h2>
      </div>

      {status === 'success' && result ? (
        <div style={s.successBox}>
          <p style={s.successHeading}>✅ Highlight saved!</p>
          <div style={s.highlightCard}>
            <p style={s.quoteText}>"{result.text}"</p>
            <p style={s.summaryText}><strong>Summary:</strong> {result.summary}</p>
            <p style={s.tagsText}>{result.tags.map((t) => `#${t}`).join(' ')}</p>
          </div>
          <button style={s.resetBtn} onClick={() => {
            setStatus('idle');
            setResult(null);
            setText('');
            setTitle('');
            setAuthor('');
            setUrl('');
          }}>
            Capture Another
          </button>
        </div>
      ) : (
        <form style={s.form} onSubmit={handleSubmit}>
          <div style={s.field}>
            <label style={s.label}>Highlighted Text *</label>
            <textarea
              style={s.textarea}
              placeholder="Paste the text you want to capture…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              required
            />
          </div>

          <div style={s.field}>
            <label style={s.label}>Source Type</label>
            <div style={s.segmented}>
              {SOURCE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  style={{ ...s.segment, ...(sourceType === t ? s.segmentActive : {}) }}
                  onClick={() => setSourceType(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div style={s.field}>
            <label style={s.label}>Title *</label>
            <input
              style={s.input}
              type="text"
              placeholder="e.g. How to Build a Second Brain"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div style={s.field}>
            <label style={s.label}>Author (optional)</label>
            <input
              style={s.input}
              type="text"
              placeholder="e.g. Tiago Forte"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
          </div>

          <div style={s.field}>
            <label style={s.label}>URL (optional)</label>
            <input
              style={s.input}
              type="url"
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>

          {status === 'error' && (
            <p style={s.errorText}>{errorMsg}</p>
          )}

          <button
            style={{
              ...s.submitBtn,
              opacity: !text.trim() || !title.trim() || status === 'submitting' ? 0.5 : 1,
            }}
            type="submit"
            disabled={!text.trim() || !title.trim() || status === 'submitting'}
          >
            {status === 'submitting' ? 'Saving…' : 'Save Highlight'}
          </button>
        </form>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100dvh',
    display: 'flex',
    flexDirection: 'column',
    padding: '1.25rem 1.25rem env(safe-area-inset-bottom)',
    gap: '1.25rem',
    maxWidth: '480px',
    margin: '0 auto',
    width: '100%',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  back: {
    background: 'none',
    border: 'none',
    color: '#9090aa',
    cursor: 'pointer',
    fontSize: '0.95rem',
    padding: 0,
  },
  title: {
    fontSize: '1.1rem',
    fontWeight: 600,
    color: '#e8e8f0',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: 500,
    color: '#9090b0',
    letterSpacing: '0.01em',
  },
  input: {
    background: '#12122a',
    border: '1px solid #2a2a4a',
    borderRadius: '10px',
    padding: '0.75rem 1rem',
    color: '#e8e8f0',
    fontSize: '1rem',
    outline: 'none',
  },
  textarea: {
    background: '#12122a',
    border: '1px solid #2a2a4a',
    borderRadius: '10px',
    padding: '0.75rem 1rem',
    color: '#e8e8f0',
    fontSize: '1rem',
    outline: 'none',
    resize: 'vertical',
    fontFamily: 'inherit',
    lineHeight: 1.6,
  },
  segmented: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  segment: {
    padding: '0.45rem 0.9rem',
    borderRadius: '8px',
    border: '1px solid #2a2a4a',
    background: '#12122a',
    color: '#9090aa',
    fontSize: '0.85rem',
    cursor: 'pointer',
  },
  segmentActive: {
    background: '#10b981',
    border: '1px solid #10b981',
    color: '#fff',
    fontWeight: 600,
  },
  submitBtn: {
    background: 'linear-gradient(135deg, #0f9d89 0%, #10b981 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '14px',
    padding: '1rem',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: '0.5rem',
  },
  errorText: {
    color: '#f87171',
    fontSize: '0.9rem',
    padding: '0.75rem 1rem',
    background: 'rgba(239,68,68,0.1)',
    borderRadius: '8px',
  },
  successBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  successHeading: {
    fontSize: '1.1rem',
    fontWeight: 600,
    color: '#34d399',
  },
  highlightCard: {
    background: '#12122a',
    border: '1px solid #2a2a4a',
    borderRadius: '12px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  quoteText: {
    color: '#c8c8e0',
    fontStyle: 'italic',
    fontSize: '0.95rem',
    lineHeight: 1.6,
  },
  summaryText: {
    color: '#a0a0c0',
    fontSize: '0.85rem',
    lineHeight: 1.5,
  },
  tagsText: {
    color: '#10b981',
    fontSize: '0.8rem',
  },
  resetBtn: {
    background: '#1e1e3a',
    color: '#e8e8f0',
    border: '1px solid #2a2a4a',
    borderRadius: '12px',
    padding: '0.875rem',
    fontSize: '0.95rem',
    fontWeight: 500,
    cursor: 'pointer',
    marginTop: '0.5rem',
  },
};
