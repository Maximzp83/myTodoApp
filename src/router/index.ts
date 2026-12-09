import { createRouter, createWebHistory } from 'vue-router'
import TodoWorkspace from '@/components/TodoWorkspace.vue'
import { hashToPath } from '@/router/hashToPath'

export function createAppRouter() {
  // Before the router reads the address, so that /#/notes opens the Notes page at /notes.
  const oldLink = hashToPath(window.location)
  if (oldLink !== null) window.history.replaceState(window.history.state, '', oldLink)

  // Firebase Hosting answers every path that is not a file with index.html
  // (firebase.json), so the app can use plain paths.
  return createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
      { path: '/', name: 'tasks', component: TodoWorkspace },
      { path: '/notes', name: 'notes', component: () => import('@/components/NotesPage.vue') },
      { path: '/:pathMatch(.*)*', redirect: '/' },
    ],
  })
}
