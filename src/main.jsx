import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import './index.css'
import App from './App.jsx'

// After a new deploy, an open tab may ask for a page file that no longer exists: reload once to pick up the new version.
window.addEventListener('vite:preloadError', (event) => {
  if (sessionStorage.getItem('rightpro_chunk_reload')) return;
  sessionStorage.setItem('rightpro_chunk_reload', '1');
  event.preventDefault();
  window.location.reload();
});
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('rightpro_chunk_reload'), 10000));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
