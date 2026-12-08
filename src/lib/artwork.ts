import type { Project } from '../types'
import { assetUrl } from './utils'

export const DEFAULT_COVER = assetUrl('assets/covers/default-cover.svg')

export function getProjectCover(project: Project): string {
  return project.cover?.trim() || DEFAULT_COVER
}
