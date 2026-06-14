import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './App'
import { ErrorBoundary } from './components/shared/ErrorBoundary'
import './styles/global.css'

// Debug: verify React mounts
console.log('[renderer] index.tsx loaded')
document.addEventListener('DOMContentLoaded', () => {
  console.log('[renderer] DOM ready, root element:', document.getElementById('root'))
})

const rootEl = document.getElementById('root')
if (!rootEl) {
  document.body.innerHTML = '<div style="color:red;padding:20px;">ERROR: #root element not found</div>'
} else {
  const root = ReactDOM.createRoot(rootEl)
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  )
}
