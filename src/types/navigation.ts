import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import type { Component } from 'vue'
import type { MessageKey } from '@/services/language'

export interface NavLink {
  id: string
  label: MessageKey
}

export interface RouteNavLink extends NavLink {
  route: string
  icon?: IconDefinition
}

export interface ComponentNavLink extends NavLink {
  component: Component
  icon: IconDefinition
}
