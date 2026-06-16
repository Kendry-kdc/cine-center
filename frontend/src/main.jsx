// frontend/src/main.jsx
//
// Punto de entrada de la aplicación React.
// Aquí "montamos" el componente principal <App /> dentro del HTML.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter habilita la navegación entre páginas
        sin recargar el navegador (rutas tipo /login, /pelicula/3, etc.) */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)