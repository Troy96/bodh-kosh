import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ingestPhoto, type SourceMeta, type EnrichedHighlight } from '../api.js';

type SourceType = SourceMeta['sourceType'];
type Status = 'idle' | 'uploading' | 'success' | 'error';

const SOURCE_TYPES: SourceType[] = ['Book', 'Magazine', 'Article', 'Post'];

export default function CapturePhoto() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('Book');
  const [status, setStatus] = useState<Status>('idle');
  const [result, setResult] = useState<EnrichedHighlight[] | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
    setStatus('idle');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!image || !title.trim()) return;

    setStatus('uploading');
    setErrorMsg('');

    try {
      const data = await ingestPhoto(image, {
        title: title.trim(),
        author: author.trim() || undefined,
        sourceType,
      });
      setResult(data.highlights);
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
        <h2 style={s.title}>Capture Photo Highlight</h2>
      </div>

      {status === 'success' && result ? (
        <div style={s.successBox}>
          <p style={s.successHeading}>✅ {result.length} highlight{result.length !== 1 ? 's' : ''} saved!</p>
          {result.map((h, i) => (
            <div key={i} style={s.highlightCard}>
              <p style={s.quoteText}>"{h.text}"</p>
              <p style={s.summaryText}><strong>Summary:</strong> {h.summary}</p>
              <p style={s.tagsText}>{h.tags.map((t) => `#${t}`).join(' ')}</p>
            </div>
          ))}
          <button style={s.resetBtn} onClick={() => {
            setStatus('idle');
            setResult(null);
            setImage(null);
            setPreview(null);
            setTitle('');
            setAuthor('');
          }}>
            Capture Another
          </button>
        </div>
      ) : (
        <form style={s.form} onSubmit={handleSubmit}>
          {/* Image capture */}
          <div style={s.imageArea} onClick={() => fileRef.current?.click()}>
            {preview ? (
              <img src={preview} alt="Preview" style={s.preview} />
            ) : (
              <div style={s.imagePlaceholder}>
                <span style={{ fontSize: '3rem' }}>📷</span>
                <p>Tap to take photo or select image</p>
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          {/* Source metadata */}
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
              placeholder="e.g. Meditations"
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
              placeholder="e.g. Marcus Aurelius"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
          </div>

          {status === 'error' && (
            <p style={s.errorText}>{errorMsg}</p>
          )}

          <button
            style={{
              ...s.submitBtn,
              opacity: !image || !title.trim() || status === 'uploading' ? 0.5 : 1,
            }}
            type="submit"
            disabled={!image || !title.trim() || status === 'uploading'}
          >
            {status === 'uploading' ? 'Processing…' : 'Extract & Save Highlights'}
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
  imageArea: {
    borderRadius: '14px',
    border: '2px dashed #3a3a5a',
    overflow: 'hidden',
    cursor: 'pointer',
    minHeight: '200px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholder: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
    color: '#6060a0',
    padding: '2rem',
    textAlign: 'center',
  },
  preview: {
    width: '100%',
    display: 'block',
    maxHeight: '360px',
    objectFit: 'cover',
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
    background: '#6c63ff',
    border: '1px solid #6c63ff',
    color: '#fff',
    fontWeight: 600,
  },
  submitBtn: {
    background: 'linear-gradient(135deg, #6c63ff 0%, #a855f7 100%)',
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
    color: '#6c63ff',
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
