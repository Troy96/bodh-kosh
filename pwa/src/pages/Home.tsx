import { useNavigate } from 'react-router-dom';

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100dvh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem 1.5rem',
    gap: '2rem',
  },
  header: {
    textAlign: 'center',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: 700,
    letterSpacing: '-0.02em',
    color: '#e8e8f0',
    marginBottom: '0.5rem',
  },
  subtitle: {
    fontSize: '0.95rem',
    color: '#9090aa',
  },
  buttonGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    width: '100%',
    maxWidth: '320px',
  },
  btn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.75rem',
    padding: '1rem 1.5rem',
    borderRadius: '14px',
    border: 'none',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'opacity 0.15s',
    WebkitTapHighlightColor: 'transparent',
  },
  btnPhoto: {
    background: 'linear-gradient(135deg, #6c63ff 0%, #a855f7 100%)',
    color: '#fff',
  },
  btnText: {
    background: 'linear-gradient(135deg, #0f9d89 0%, #10b981 100%)',
    color: '#fff',
  },
  footer: {
    fontSize: '0.8rem',
    color: '#606080',
    textAlign: 'center',
  },
};

export default function Home() {
  const navigate = useNavigate();

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Knowledge Pipeline</h1>
        <p style={styles.subtitle}>Your personal second brain builder</p>
      </div>

      <div style={styles.buttonGroup}>
        <button
          style={{ ...styles.btn, ...styles.btnPhoto }}
          onClick={() => navigate('/capture/photo')}
        >
          <span style={{ fontSize: '1.4rem' }}>📸</span>
          Capture from Book / Magazine
        </button>

        <button
          style={{ ...styles.btn, ...styles.btnText }}
          onClick={() => navigate('/capture/text')}
        >
          <span style={{ fontSize: '1.4rem' }}>📝</span>
          Paste Text Highlight
        </button>
      </div>

      <p style={styles.footer}>
        Highlights are saved to Obsidian&nbsp;&amp;&nbsp;Notion automatically.
      </p>
    </div>
  );
}
