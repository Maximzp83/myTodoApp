import { createRouter, createWebHistory } from 'vue-router'
import NotesPage from '@/components/NotesPage.vue'
import { hashToPath } from '@/router/hashToPath'

export function createAppRouter() {
  // Before the router reads the address, so that an old /#/notes link becomes /notes.
  const oldLink = hashToPath(window.location)
  if (oldLink !== null) window.history.replaceState(window.history.state, '', oldLink)

  // Firebase Hosting answers every path that is not a file with index.html
  // (firebase.json), so the app can use plain paths.
  return createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
      { path: '/', name: 'notes', component: NotesPage },
      { path: '/tasks', name: 'tasks', component: () => import('@/components/TodoWorkspace.vue') },
      // Notes lived at /notes before they became the start page.
      { path: '/notes', redirect: '/' },
      { path: '/:pathMatch(.*)*', redirect: '/' },
    ],
  })
}
