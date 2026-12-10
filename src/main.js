import './style.css'

import { createApp } from 'vue'
import App from './App.vue'
import { loadFontsAfterFirstPaint } from './fonts.js'

createApp(App).mount('#app')
loadFontsAfterFirstPaint()
