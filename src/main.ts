import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { createAppRouter } from './router'
import { useAuthStore } from './stores/auth'
import './assets/main.css'

const pinia = createPinia()
const app = createApp(App).use(pinia)
// Email links bring one-time values in the address; take them before the router reads it.
useAuthStore(pinia).takeEmailLink()
app.use(createAppRouter()).mount('#app')
