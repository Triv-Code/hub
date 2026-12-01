import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
  type RouterScrollBehavior,
} from 'vue-router'
import { profile } from '@/content/profile'
import HomeView from '../views/HomeView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** Tab title before the site name, e.g. "Resume". */
    title?: string
    /** Show the location under the title in the header, as on a printed resume. */
    showLocation?: boolean
  }
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    children: [
      {
        // A child of home, so the contact modal always opens over the home page
        path: 'contact',
        name: 'contact',
        component: () => import('../features/contact/ContactModal.vue'),
        meta: { title: 'Contact' },
      },
    ],
  },
  {
    path: '/resume',
    name: 'resume',
    component: () => import('../views/ResumeView.vue'),
    meta: { title: 'Resume', showLocation: true },
  },
  {
    // Any other path. The host serves the app for every URL, so this is what a mistyped link shows.
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../views/NotFoundView.vue'),
    meta: { title: 'Page not found' },
  },
]

export const scrollBehavior: RouterScrollBehavior = (to, from, savedPosition) => {
  if (savedPosition) return savedPosition
  if (to.hash) return { el: to.hash }
  // Opening or closing Contact over home leaves the page where it is
  if (to.matched[0]?.name === 'home' && from.matched[0]?.name === 'home') return false
  return { top: 0 }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior,
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · ${profile.name}` : profile.name
})

export default router
