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
    firstName: 'Nombre',
    firstPage: 'Ir a la primera página',
    firstSurname: 'Primer apellido',
    groups: 'Grupos',
    invalidPage: 'El número de página no es válido.',
    invalidPageSize: 'El número de resultados por página no es válido.',
    invalidSort: 'La ordenación solicitada no es válida.',
    language: 'Idioma',
    light: 'Claro',
    link1: 'Enlace 1',
    link2: 'Enlace 2',
    link3: 'Enlace 3',
    matriculations: 'Matriculaciones',
    navigation: 'Abrir navegación',
    next: 'Siguiente',
    noRoles: 'Sin roles asignados.',
    password: 'Contraseña',
    pagination: 'Paginación',
    previous: 'Anterior',
    roles: 'Roles',
    retry: 'Reintentar',
    resultsPerPage: 'Resultados por página',
    save: 'Guardar',
    saveYearError: 'No se pudo guardar el año activo.',
    saving: 'Guardando…',
    search: 'Buscar',
    secondSurname: 'Segundo apellido',
    selectTheme: 'Seleccionar tema',
    selectYear: 'Selecciona un año',
    settings: 'Configuración',
    settingsYear: 'Configurar año',
    settingsYearDescription: 'Configura el año académico actual para el sistema.',
    signIn: 'Entrar',
    signOut: 'Cerrar sesión',
    signingIn: 'Entrando…',
    sortAscending: 'Ordenar ascendente',
    sortDescending: 'Ordenar descendente',
    students: 'Alumnos',
    studentCode: 'Código',
    studentsEmpty: 'No hay alumnos disponibles.',
    studentsLoadError: 'No se pudieron cargar los alumnos.',
    studentsLoading: 'Cargando alumnos…',
    system: 'Sistema',
    settingsUploadMatriculations: 'Subir matriculaciones',
    settingsUploadMatriculationsDescription: 'Sube un archivo CSV con las matriculaciones de los alumnos.',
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
    firstName: 'Izena',
    firstPage: 'Lehen orrialdera joan',
    firstSurname: 'Lehen abizena',
    groups: 'Taldeak',
    invalidPage: 'Orrialde-zenbakia ez da baliozkoa.',
    invalidPageSize: 'Orrialdeko emaitza kopurua ez da baliozkoa.',
    invalidSort: 'Eskatutako ordenazioa ez da baliozkoa.',
    language: 'Hizkuntza',
    light: 'Argia',
    link1: '1. esteka',
    link2: '2. esteka',
    link3: '3. esteka',
    matriculations: 'Matrikulazioak',
    navigation: 'Nabigazioa ireki',
    next: 'Hurrengoa',
    noRoles: 'Ez dago rol esleiturik.',
    password: 'Pasahitza',
    pagination: 'Orrialdekatzea',
    previous: 'Aurrekoa',
    roles: 'Rolak',
    retry: 'Saiatu berriro',
    resultsPerPage: 'Emaitzak orrialdeko',
    save: 'Gorde',
    saveYearError: 'Ezin izan da urte aktiboa gorde.',
    saving: 'Gordetzen…',
    search: 'Bilatu',
    secondSurname: 'Bigarren abizena',
    selectTheme: 'Gaia hautatu',
    selectYear: 'Hautatu urte bat',
    settings: 'Ezarpenak',
    settingsYear: 'Urtea ezarri',
    settingsYearDescription: 'Ezarri sistemaren uneko ikasturtea.',
    signIn: 'Sartu',
    signOut: 'Saioa amaitu',
    signingIn: 'Sartzen…',
    sortAscending: 'Ordena gorakorrean ordenatu',
    sortDescending: 'Ordena beherakorrean ordenatu',
    students: 'Ikasleak',
    studentCode: 'Kodea',
    studentsEmpty: 'Ez dago ikaslerik eskuragarri.',
    studentsLoadError: 'Ezin izan dira ikasleak kargatu.',
    studentsLoading: 'Ikasleak kargatzen…',
    system: 'Sistema',
    settingsUploadMatriculations: 'Igo matriculazioak',
    settingsUploadMatriculationsDescription: 'Igo CSV fitxategia ikasleen matriculazioak gordetzeko.',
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
