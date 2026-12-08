import type { Project } from '../types'

export const DEFAULT_COVER = '/assets/covers/default-cover.svg'

export function getProjectCover(project: Project): string {
  return project.cover?.trim() || DEFAULT_COVER
}
