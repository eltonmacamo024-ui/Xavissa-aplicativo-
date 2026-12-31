import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Ocorreu um erro inesperado ao abrir a aplicação.'
    };
  }

  componentDidCatch(error, info) {
    console.error('XAVISSA render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f4f6f3', color: '#26352d', fontFamily: 'Arial, sans-serif' }}>
          <section role="alert" style={{ width: 'min(100%, 520px)', padding: 24, border: '1px solid #d7ded5', borderRadius: 16, background: '#fff', boxShadow: '0 12px 36px rgba(0,0,0,.08)' }}>
            <h1 style={{ marginTop: 0 }}>A XAVISSA encontrou um erro ao abrir</h1>
            <p style={{ lineHeight: 1.5 }}>A aplicação não conseguiu apresentar esta página. Os dados não foram alterados.</p>
            <p style={{ padding: 12, borderRadius: 8, background: '#fff4e6', color: '#805c29', overflowWrap: 'anywhere' }}>{this.state.message}</p>
            <button type="button" onClick={() => window.location.reload()} style={{ padding: '12px 18px', border: 0, borderRadius: 9, background: '#26352d', color: '#fff', fontWeight: 700 }}>Tentar novamente</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(error => {
      console.error('XAVISSA service worker registration failed:', error);
    });
  });
}
