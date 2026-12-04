import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { ThemeProvider } from './context/ThemeContext'
import { LanguageProvider } from './context/LanguageContext'
import { AuthProvider } from './context/AuthContext'

// Error Boundary to catch and display runtime crashes instead of blank page
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    this.setState({ info });
    console.error('React Error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          background: '#FFFFFF', fontFamily: 'monospace', padding: '40px'
        }}>
          <div style={{
            maxWidth: '700px', background: '#FFF5F5', border: '1px solid #FFCDD2',
            borderRadius: '12px', padding: '24px'
          }}>
            <h1 style={{ color: '#C62828', fontSize: '18px', marginBottom: '12px' }}>
              Application Error
            </h1>
            <pre style={{
              background: '#fff', border: '1px solid #FFCDD2', borderRadius: '8px',
              padding: '12px', fontSize: '12px', overflowX: 'auto',
              color: '#333', whiteSpace: 'pre-wrap', wordBreak: 'break-word'
            }}>
              {this.state.error && this.state.error.toString()}
              {'\n\n'}
              {this.state.info && this.state.info.componentStack}
            </pre>
            <button
              onClick={() => window.location.reload()}
              style={{
                marginTop: '16px', padding: '8px 20px', background: '#212F52',
                color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer',
                fontSize: '13px', fontWeight: '600'
              }}
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)
