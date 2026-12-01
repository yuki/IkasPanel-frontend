import { ref } from 'vue'

export type Language = 'es' | 'eu'

const messages = {
  es: {
    academicYear: 'Año académico',
    close: 'Cerrar',
    connectionError: 'No se pudo conectar con el servidor',
    dark: 'Oscuro',
    dashboard: 'Panel',
    email: 'Correo electrónico',
    groups: 'Grupos',
    language: 'Idioma',
    light: 'Claro',
    link1: 'Enlace 1',
    link2: 'Enlace 2',
    link3: 'Enlace 3',
    matriculations: 'Matriculaciones',
    navigation: 'Abrir navegación',
    noRoles: 'Sin roles asignados.',
    password: 'Contraseña',
    roles: 'Roles',
    retry: 'Reintentar',
    save: 'Guardar',
    saveYearError: 'No se pudo guardar el año activo.',
    saving: 'Guardando…',
    search: 'Buscar',
    selectTheme: 'Seleccionar tema',
    selectYear: 'Selecciona un año',
    settings: 'Configuración',
    settingsYear: 'Configurar año',
    settingsYearDescription: 'Configura el año académico actual para el sistema.',
    signIn: 'Entrar',
    signOut: 'Cerrar sesión',
    signingIn: 'Entrando…',
    students: 'Alumnos',
    system: 'Sistema',
    welcome: 'Bienvenido',
    yearsEmpty: 'No hay años disponibles.',
    yearsLoadError: 'No se pudieron cargar los años.',
    yearsLoading: 'Cargando años…',
    yearSaved: 'Año activo guardado.',
  },
  eu: {
    academicYear: 'Ikasturtea',
    close: 'Itxi',
    connectionError: 'Ezin izan da zerbitzariarekin konektatu',
    dark: 'Iluna',
    dashboard: 'Panela',
    email: 'Helbide elektronikoa',
    groups: 'Taldeak',
    language: 'Hizkuntza',
    light: 'Argia',
    link1: '1. esteka',
    link2: '2. esteka',
    link3: '3. esteka',
    matriculations: 'Matrikulazioak',
    navigation: 'Nabigazioa ireki',
    noRoles: 'Ez dago rol esleiturik.',
    password: 'Pasahitza',
    roles: 'Rolak',
    retry: 'Saiatu berriro',
    save: 'Gorde',
    saveYearError: 'Ezin izan da urte aktiboa gorde.',
    saving: 'Gordetzen…',
    search: 'Bilatu',
    selectTheme: 'Gaia hautatu',
    selectYear: 'Hautatu urte bat',
    settings: 'Ezarpenak',
    settingsYear: 'Urtea ezarri',
    settingsYearDescription: 'Ezarri sistemaren uneko ikasturtea.',
    signIn: 'Sartu',
    signOut: 'Saioa amaitu',
    signingIn: 'Sartzen…',
    students: 'Ikasleak',
    system: 'Sistema',
    welcome: 'Ongi etorri',
    yearsEmpty: 'Ez dago urterik eskuragarri.',
    yearsLoadError: 'Ezin izan dira urteak kargatu.',
    yearsLoading: 'Urteak kargatzen…',
    yearSaved: 'Urte aktiboa gorde da.',
  },
} as const

export type MessageKey = keyof typeof messages.es

const language = ref<Language>('es')

export function initLanguage() {
  const saved = window.localStorage.getItem('language')
  language.value = saved === 'eu' ? 'eu' : 'es'
  document.documentElement.lang = language.value
}

export function useLanguage() {
  function setLanguage(value: Language) {
    language.value = value
    window.localStorage.setItem('language', value)
    document.documentElement.lang = value
  }

  function t(key: MessageKey): string {
    return messages[language.value][key]
  }

  return { language, setLanguage, t }
}
