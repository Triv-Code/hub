import { createRouter, createWebHistory } from 'vue-router'
import { profile } from '@/content/profile'
import HomeView from '../views/HomeView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** Tab title before the site name, e.g. "Resume". */
    title?: string
    /** Document-style pages (the resume) hide the Mode control. */
    hideThemeControl?: boolean
    /** Show the location under the title in the header, as on a printed resume. */
    showLocation?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/resume',
      name: 'resume',
      component: () => import('../views/ResumeView.vue'),
      meta: { title: 'Resume', hideThemeControl: true, showLocation: true },
    },
  ],
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · ${profile.name}` : profile.name
})

export default router
