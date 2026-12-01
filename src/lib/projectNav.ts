import { findProject } from '../data/projects'
import { useUniverse } from '../store/universe'

/** Project case studies are deep-linkable (#work/<slug>) and the browser Back button closes them. */
const HASH = /^#work\/([\w-]+)$/

export function openProject(slug: string) {
  if (!findProject(slug)) return
  history.pushState({ project: slug }, '', `#work/${slug}`)
  useUniverse.getState().setOpenProject(slug)
}

export function switchProject(slug: string) {
  if (!findProject(slug)) return
  history.replaceState({ project: slug }, '', `#work/${slug}`)
  useUniverse.getState().setOpenProject(slug)
}

export function closeProject() {
  if (history.state?.project) {
    history.back()
  } else {
    history.replaceState(null, '', location.pathname + location.search)
    useUniverse.getState().setOpenProject(null)
  }
}

export function syncProjectFromUrl() {
  const match = location.hash.match(HASH)
  const slug = match && findProject(match[1]) ? match[1] : null
  useUniverse.getState().setOpenProject(slug)
}
