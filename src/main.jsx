import React from 'react'
import ReactDOM from 'react-dom/client'
import '@/registerFonts.js'
import App from '@/App.jsx'
import '@/index.css'
import '@/components/loading/loadingDarkRed.css'
import 'sweetalert2/dist/sweetalert2.min.css'

const STAGE_THEME_IDS = ['theme-dark', 'theme-light', 'theme-video', 'theme-white', 'theme-red', 'theme-purple', 'theme-custom']
const KEPT_THEMES = ['theme-dark', 'theme-red', 'theme-purple', 'theme-video', 'theme-custom']
if (localStorage.getItem('stage-theme') === 'theme-yellow') localStorage.setItem('stage-theme', 'theme-purple')
const savedTheme = KEPT_THEMES.includes(localStorage.getItem('stage-theme'))
  ? localStorage.getItem('stage-theme')
  : 'theme-dark'
localStorage.setItem('stage-theme', savedTheme)
const html = document.documentElement
STAGE_THEME_IDS.forEach((id) => html.classList.remove(id))
html.classList.add(savedTheme)
if (['theme-dark', 'theme-red', 'theme-purple', 'theme-video'].includes(savedTheme)) html.classList.add('dark')
else html.classList.remove('dark')

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
