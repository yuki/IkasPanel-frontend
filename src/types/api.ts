/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

type UtilRequiredKeys<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

export interface NotebookLessonday {
  /** @format uuid */
  notebook_id: string;
  evaluation: "e1" | "e2" | "e3";
  /** @format date */
  date: string;
  /** Cualquier valor JSON o null */
  lessonday:
    | object
    | null
    | any[]
    | null
    | string
    | null
    | number
    | null
    | boolean
    | null;
  /** ETag fuerte de la fila, incluidas las comillas */
  etag: string;
}

export interface LoginInput {
  /** @format password */
  password: string;
}

export interface AuthUser {
  id: number;
  name: string;
  roles: string[];
  permissions: string[];
}

export interface AccessUser {
  id: number;
  name: string;
  roles: string[];
  permissions: string[];
  direct_permissions: string[];
}

export interface AccessRole {
  name: string;
  permissions: string[];
}

export interface UpdateUserRolesInput {
  roles: ("God" | "Admin" | "Ikasketaburu" | "Profesor" | "Tutor")[];
}

export interface UpdateUserPermissionsInput {
  permissions: string[];
}

export interface Student {
  /** @format uuid */
  id: string;
  nombre: string;
  apellido1: string;
  apellido2?: string | null;
  /** @format date */
  fecha_nacimiento: string;
  cod_alumno: number;
  tipo_documento?: "dni" | "otro" | "permiso residencia" | null;
  documento?: string | null;
  sexo: "varon" | "mujer";
  /** @format email */
  email?: string | null;
  /** @format email */
  email_ikasgunea?: string | null;
  telefono1?: string | null;
  telefono2?: string | null;
  numero_ss?: string | null;
  die?: string | null;
  pasaporte?: string | null;
  datos_adicionales?: StudentAdditionalData | null;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface StudentInput {
  nombre: string;
  apellido1: string;
  apellido2?: string | null;
  /** @format date */
  fecha_nacimiento: string;
  cod_alumno: number;
  tipo_documento?: "dni" | "otro" | "permiso residencia" | null;
  documento?: string | null;
  sexo: "varon" | "mujer";
  /** @format email */
  email?: string | null;
  /** @format email */
  email_ikasgunea?: string | null;
  telefono1?: string | null;
  telefono2?: string | null;
  numero_ss?: string | null;
  die?: string | null;
  pasaporte?: string | null;
  datos_adicionales?: StudentAdditionalData | null;
}

export interface StudentUpdateInput {
  nombre?: string;
  apellido1?: string;
  apellido2?: string | null;
  /** @format date */
  fecha_nacimiento?: string;
  cod_alumno?: number;
  tipo_documento?: "dni" | "otro" | "permiso residencia" | null;
  documento?: string | null;
  sexo?: "varon" | "mujer";
  /** @format email */
  email?: string | null;
  /** @format email */
  email_ikasgunea?: string | null;
  telefono1?: string | null;
  telefono2?: string | null;
  numero_ss?: string | null;
  die?: string | null;
  pasaporte?: string | null;
  datos_adicionales?: StudentAdditionalData | null;
}

export interface StudentAdditionalData {
  nacimiento_pais?: string | null;
  nacimiento_provincia?: string | null;
  nacimiento_municipio?: string | null;
  residencia_pais?: string | null;
  residencia_provincia?: string | null;
  residencia_municipio?: string | null;
  residencia_localidad?: string | null;
  residencia_calle?: string | null;
  residencia_escalera?: string | null;
  residencia_piso?: string | null;
  residencia_mano?: string | null;
  residencia_puerta?: string | null;
  residencia_direccion?: string | null;
  residencia_cp?: string | null;
  nacionalidad?: string | null;
  idioma_correspondencia?: "Castellano" | "Euskera" | "Bilingüe" | null;
  familia_separada?: boolean;
  imagen_autoriza?: boolean;
  codseccion?: string | null;
}

export interface Family {
  /** @format uuid */
  id: string;
  nombre: string;
  nombre_corto: string;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface FamilyInput {
  nombre: string;
  nombre_corto: string;
}

export interface FamilyUpdateInput {
  nombre?: string;
  nombre_corto?: string;
}

export interface Level {
  /** @format uuid */
  id: string;
  codigo: number;
  nombre: string;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface LevelInput {
  codigo: number;
  nombre: string;
}

export interface LevelUpdateInput {
  codigo?: number;
  nombre?: string;
}

export interface Year {
  /** @example 2025 */
  id: number;
  /** @default false */
  activo: boolean;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface YearInput {
  /**
   * @min 2025
   * @example 2029
   */
  id: number;
  /** @default false */
  activo?: boolean;
}

export interface YearUpdateInput {
  activo?: boolean;
}

export interface Guardian {
  /** @format uuid */
  id: string;
  nombre: string;
  apellido1: string;
  apellido2?: string | null;
  /** @format date */
  fecha_nacimiento?: string | null;
  documento?: string | null;
  tipo_documento?: "dni" | "otro" | "permiso residencia" | null;
  sexo?: "varon" | "mujer" | null;
  telefono1?: string | null;
  telefono2?: string | null;
  /** @format email */
  email?: string | null;
  /** @format email */
  email_ikasgunea?: string | null;
  die?: string | null;
  pasaporte?: string | null;
  datos_adicionales?: Record<string, any> | null;
  students?: StudentWithRelation[];
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface GuardianWithRelation {
  /** @format uuid */
  id: string;
  nombre: string;
  apellido1: string;
  apellido2?: string | null;
  /** @format date */
  fecha_nacimiento?: string | null;
  documento?: string | null;
  tipo_documento?: "dni" | "otro" | "permiso residencia" | null;
  sexo?: "varon" | "mujer" | null;
  telefono1?: string | null;
  telefono2?: string | null;
  /** @format email */
  email?: string | null;
  /** @format email */
  email_ikasgunea?: string | null;
  die?: string | null;
  pasaporte?: string | null;
  datos_adicionales?: Record<string, any> | null;
  pivot: RelationPivot;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export type StudentWithRelation = Student & {
  pivot?: RelationPivot;
};

export interface RelationPivot {
  /** @format uuid */
  guardian_id?: string;
  /** @format uuid */
  student_id?: string;
  /** @example "abuelo/a" */
  relacion?: string;
}

export interface GuardianInput {
  nombre: string;
  apellido1: string;
  apellido2?: string | null;
  /** @format date */
  fecha_nacimiento?: string | null;
  documento?: string | null;
  tipo_documento?: "dni" | "otro" | "permiso residencia" | null;
  sexo?: "varon" | "mujer" | null;
  telefono1?: string | null;
  telefono2?: string | null;
  /** @format email */
  email?: string | null;
  /** @format email */
  email_ikasgunea?: string | null;
  die?: string | null;
  pasaporte?: string | null;
  datos_adicionales?: Record<string, any> | null;
  /** Estudiantes relacionados y tipo de relación (abuelo/a, hermano/a, ...) */
  students?: {
    /** @format uuid */
    id: string;
    /** @example "abuelo/a" */
    relacion: string;
  }[];
}

export interface GuardianUpdateInput {
  nombre?: string;
  apellido1?: string;
  apellido2?: string | null;
  /** @format date */
  fecha_nacimiento?: string | null;
  documento?: string | null;
  tipo_documento?: "dni" | "otro" | "permiso residencia" | null;
  sexo?: "varon" | "mujer" | null;
  telefono1?: string | null;
  telefono2?: string | null;
  /** @format email */
  email?: string | null;
  /** @format email */
  email_ikasgunea?: string | null;
  die?: string | null;
  pasaporte?: string | null;
  datos_adicionales?: Record<string, any> | null;
  /** Estudiantes relacionados y tipo de relación (abuelo/a, hermano/a, ...) */
  students?: {
    /** @format uuid */
    id: string;
    /** @example "abuelo/a" */
    relacion: string;
  }[];
}

export interface PaginationSummary {
  /** @example 1 */
  current_page: number;
  /** @example 50 */
  per_page: number;
  /** @example 0 */
  total: number;
}

/** Campos del paginador de Laravel; se devuelven siempre, también sin resultados. */
export type Pagination = UtilRequiredKeys<
  PaginationSummary,
  "current_page" | "per_page" | "total"
> & {
  /** @example 1 */
  last_page: number;
  from: number | null;
  to: number | null;
  path: string;
  first_page_url: string;
  last_page_url: string;
  next_page_url: string | null;
  prev_page_url: string | null;
  links: {
    url: string | null;
    label: string;
    page: number | null;
    active: boolean;
  }[];
};

export interface Cycle {
  /** @format uuid */
  id: string;
  codigo: number;
  nombre: string;
  /** @format uuid */
  family_id: string | null;
  /** @format uuid */
  level_id: string;
  family: Family | null;
  level: Level;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface CycleInput {
  codigo: number;
  nombre: string;
  /** @format uuid */
  family_id?: string | null;
  /** @format uuid */
  level_id: string;
}

export interface CycleUpdateInput {
  codigo?: number;
  nombre?: string;
  /** @format uuid */
  family_id?: string | null;
  /** @format uuid */
  level_id?: string;
}

export interface Module {
  /** @format uuid */
  id: string;
  codigo: number;
  nombre: string;
  nombre_eus: string;
  /** @min 0 */
  horas?: number | null;
  /**
   * Nulo en el módulo especial de código 0.
   * @format uuid
   */
  cycle_id: string | null;
  cycle: Cycle | null;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface ModuleInput {
  /** El código 0 está reservado para el módulo especial. */
  codigo: number;
  nombre: string;
  nombre_eus: string;
  /** @min 0 */
  horas?: number | null;
  /** @format uuid */
  cycle_id: string;
}

export interface ModuleUpdateInput {
  codigo?: number;
  nombre?: string;
  nombre_eus?: string;
  /** @min 0 */
  horas?: number | null;
  /** @format uuid */
  cycle_id?: string;
}

export interface CourseInput {
  nombre: string;
}

export interface CourseUpdate {
  nombre?: string;
}

export type Course = CourseInput & {
  /** @format uuid */
  id: string;
};

export interface CalendarInput {
  year_id: number;
  /** @format date */
  inicio_curso_lectivo: string;
  /** @format date */
  fin_curso_lectivo: string;
  lectivos_sin_clase: any[];
  festivos: any[];
  carnaval?: any[] | null;
  fiestas_locales?: any[] | null;
  vacaciones: any[];
  puentes?: any[] | null;
  levels?: any[] | null;
  cycles?: any[] | null;
}

export interface CalendarUpdate {
  year_id?: number;
  /** @format date */
  inicio_curso_lectivo?: string;
  /** @format date */
  fin_curso_lectivo?: string;
  lectivos_sin_clase?: any[];
  festivos?: any[];
  carnaval?: any[] | null;
  fiestas_locales?: any[] | null;
  vacaciones?: any[];
  puentes?: any[] | null;
  levels?: any[] | null;
  cycles?: any[] | null;
}

export type Calendar = CalendarInput & {
  id: number;
};

export interface CoverFields {
  user_id?: number;
  /** @format date */
  fecha?: string;
  /** @maxLength 255 */
  hora?: string;
  observaciones?: string | null;
}

export type CoverInput = UtilRequiredKeys<
  CoverFields,
  "user_id" | "fecha" | "hora"
>;

export type Cover = CoverInput & {
  /** @format uuid */
  id: string;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
};

export type CoverListItem = Cover & {
  user: {
    id: number;
    name: string;
  };
  pivot: {
    /** @format uuid */
    absence_id: string;
    /** @format uuid */
    cover_id: string;
    /** @example "2026-12-23 10:00:00" */
    created_at: string;
  };
};

export interface AbsenceFields {
  user_ausente?: number | null;
  created_by?: number;
  /** @format date */
  fecha?: string;
  horas?: string;
  /** @format uuid */
  group_id?: string;
  aula?: string;
  tarea?: string;
}

export type AbsenceInput = UtilRequiredKeys<
  AbsenceFields,
  | "user_ausente"
  | "created_by"
  | "fecha"
  | "horas"
  | "group_id"
  | "aula"
  | "tarea"
>;

export type Absence = AbsenceInput & {
  /** @format uuid */
  id: string;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
};

export type AbsenceListItem = Absence & {
  absent_user: {
    id: number;
    name: string;
  } | null;
  creator: {
    id: number;
    name: string;
  };
  group: {
    /** @format uuid */
    id: string;
    nombre: string;
  };
  covers: CoverListItem[];
};

export interface TeachingModeInput {
  codigo: number;
  nombre: string;
}

export interface TeachingModeUpdate {
  codigo?: number;
  nombre?: string;
}

export type TeachingMode = TeachingModeInput & {
  /** @format uuid */
  id: string;
};

export interface NotebookInput {
  /** @format uuid */
  group_id: string;
  year_id: number;
  /** @format uuid */
  module_id: string;
  user_id: number;
  e1?: object | null;
  e2?: object | null;
  e3?: object | null;
  f1?: object | null;
  f2?: object | null;
  settings?: object | null;
}

export interface NotebookUpdate {
  /** @format uuid */
  group_id?: string;
  year_id?: number;
  /** @format uuid */
  module_id?: string;
  user_id?: number;
  e1?: object | null;
  e2?: object | null;
  e3?: object | null;
  f1?: object | null;
  f2?: object | null;
  settings?: object | null;
}

export type Notebook = NotebookInput & {
  /** @format uuid */
  id: string;
};

export type NotebookListItem = Notebook & {
  group: {
    /** @format uuid */
    id: string;
    nombre: string;
  };
  module: {
    /** @format uuid */
    id: string;
    nombre: string;
    nombre_eus: string;
    horas: number | null;
  };
};

/** Formato recomendado para la asistencia de una evaluación. El servidor no valida los campos individuales. */
export interface NotebookAttendanceEvaluation {
  /** Identificador de la evaluación, por ejemplo e1 o e2 */
  evaluation?: string;
  /** Cantidad justificada de la evaluación */
  justified?: number;
  /** Faltas de la evaluación */
  absences?: {
    /** @format date */
    date?: string;
    hours?: number;
    /** Observación opcional */
    observation?: string;
  }[];
}

/** @example {"attendance":[{"evaluation":"e1","justified":2,"absences":[{"date":"2026-09-07","hours":2,"observation":"Cita médica"},{"date":"2026-09-09","hours":1}]},{"evaluation":"e2","justified":0,"absences":[{"date":"2027-01-11","hours":1,"observation":"Llegada tarde"}]}]} */
export interface NotebookStudentAttendance {
  /** Array completo de asistencia. Se recomienda un objeto por evaluación; el servidor también admite otros valores JSON. */
  attendance: NotebookAttendanceEvaluation[];
}

export interface NotebookStudentsAttendanceItem {
  /** @format uuid */
  student_id: string;
  attendance: NotebookAttendanceEvaluation[];
  /**
   * ETag fuerte, entre comillas, compatible con If-Match del PUT individual
   * @example ""version""
   */
  etag: string;
}

export interface GroupInput {
  /** @maxLength 30 */
  nombre: string;
  /** @format uuid */
  cycle_id: string;
  /** @format uuid */
  course_id: string;
  modelo_linguistico: number;
}

export interface GroupUpdate {
  /** @maxLength 30 */
  nombre?: string;
  /** @format uuid */
  cycle_id?: string;
  /** @format uuid */
  course_id?: string;
  modelo_linguistico?: number;
}

export type Group = GroupInput & {
  /** @format uuid */
  id: string;
};

export type GroupListItem = Group & {
  cycle: {
    /** @format uuid */
    id: string;
    nombre: string;
  };
  course: {
    /** @format uuid */
    id: string;
    nombre: string;
  };
};

export interface GroupModuleInput {
  year_id: number;
  modules: string[];
}

export interface EnrollmentModuleInput {
  /** @format uuid */
  id: string;
  /** @format uuid */
  course_id?: string | null;
  convalidada?: boolean | null;
  exento?: boolean | null;
  datos_adicionales?: Record<string, any> | null;
}

export interface EnrollmentUpdate {
  /** @format uuid */
  student_id?: string;
  year_id?: number;
  /**
   * Ciclo de la matrícula; todos los módulos (salvo el de código 0) deben pertenecer a él.
   * @format uuid
   */
  cycle_id?: string;
  indice_solicitud_matricula?: number;
  numero_solicitud_matricula?: string | null;
  /** @format date-time */
  fecha_solicitud_matricula?: string | null;
  turno?: "Matutino" | "Vespertino" | null;
  modelo_linguistico?: number | null;
  /** Estado existente en el catálogo de matrículas. */
  estado?: string | null;
  /** @format uuid */
  teaching_mode_id?: string | null;
  /** Datos adicionales compartidos por la matrícula; PATCH combina las claves enviadas. */
  datos_adicionales?: Record<string, any> | null;
  /** Si se envía, sustituye los módulos de la matrícula. */
  modules?: EnrollmentModuleInput[];
}

export type EnrollmentInput = UtilRequiredKeys<
  EnrollmentUpdate,
  "student_id" | "year_id" | "cycle_id" | "indice_solicitud_matricula"
>;

export interface StudentEnrollment {
  /** @format uuid */
  id: string;
  /** @format uuid */
  student_id: string;
  year_id: number;
  /** @format uuid */
  cycle_id?: string | null;
  indice_solicitud_matricula: number;
  numero_solicitud_matricula?: string | null;
  fecha_solicitud_matricula?: string | null;
  turno?: "Matutino" | "Vespertino" | null;
  modelo_linguistico?: number | null;
  estado?: string | null;
  enrollment_state_id?: number | null;
  /** @format uuid */
  teaching_mode_id?: string | null;
  /** Datos adicionales compartidos por la matrícula. */
  datos_adicionales?: Record<string, any> | null;
  student?: Student;
  year?: Year;
  teaching_mode?: TeachingMode | null;
  cycle?: Cycle | null;
}

export interface Enrollment {
  /** @format uuid */
  id: string;
  /** @format uuid */
  student_id: string;
  year_id: number;
  /** @format uuid */
  cycle_id?: string | null;
  indice_solicitud_matricula: number;
  numero_solicitud_matricula?: string | null;
  fecha_solicitud_matricula?: string | null;
  turno?: "Matutino" | "Vespertino" | null;
  modelo_linguistico?: number | null;
  estado?: string | null;
  enrollment_state_id?: number | null;
  /** @format uuid */
  teaching_mode_id?: string | null;
  /** Datos adicionales compartidos por la matrícula. */
  datos_adicionales?: Record<string, any> | null;
  student?: Student;
  year?: Year;
  cycle?: Cycle | null;
  teaching_mode?: TeachingMode | null;
  modules?: {
    /** @format uuid */
    id?: string;
    codigo?: number;
    nombre?: string;
    pivot?: {
      /** @format uuid */
      course_id?: string | null;
      convalidada?: boolean | null;
      exento?: boolean | null;
      datos_adicionales?: Record<string, any> | null;
    };
  }[];
}

import type {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  HeadersDefaults,
  ResponseType,
} from "axios";
import axios from "axios";

export type QueryParamsType = Record<string | number, any>;

export interface FullRequestParams
  extends Omit<AxiosRequestConfig, "data" | "params" | "url" | "responseType"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseType;
  /** request body */
  body?: unknown;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown>
  extends Omit<AxiosRequestConfig, "data" | "cancelToken"> {
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<AxiosRequestConfig | void> | AxiosRequestConfig | void;
  secure?: boolean;
  format?: ResponseType;
}

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public instance: AxiosInstance;
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private secure?: boolean;
  private format?: ResponseType;

  constructor({
    securityWorker,
    secure,
    format,
    ...axiosConfig
  }: ApiConfig<SecurityDataType> = {}) {
    this.instance = axios.create({
      ...axiosConfig,
      baseURL: axiosConfig.baseURL || "",
    });
    this.secure = secure;
    this.format = format;
    this.securityWorker = securityWorker;
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected mergeRequestParams(
    params1: AxiosRequestConfig,
    params2?: AxiosRequestConfig,
  ): AxiosRequestConfig {
    const method = params1.method || (params2 && params2.method);

    return {
      ...this.instance.defaults,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...((method &&
          this.instance.defaults.headers[
            method.toLowerCase() as keyof HeadersDefaults
          ]) ||
          {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected stringifyFormItem(formItem: unknown) {
    if (typeof formItem === "object" && formItem !== null) {
      return JSON.stringify(formItem);
    } else {
      return `${formItem}`;
    }
  }

  protected createFormData(input: Record<string, unknown>): FormData {
    if (input instanceof FormData) {
      return input;
    }
    return Object.keys(input || {}).reduce((formData, key) => {
      const property = input[key];
      const propertyContent: any[] =
        property instanceof Array ? property : [property];

      for (const formItem of propertyContent) {
        const isFileType = formItem instanceof Blob || formItem instanceof File;
        formData.append(
          key,
          isFileType ? formItem : this.stringifyFormItem(formItem),
        );
      }

      return formData;
    }, new FormData());
  }

  public request = async <T = any, _E = any>({
    secure,
    path,
    type,
    query,
    format,
    body,
    ...params
  }: FullRequestParams): Promise<AxiosResponse<T>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const responseFormat = format || this.format || undefined;

    if (
      type === ContentType.FormData &&
      body &&
      body !== null &&
      typeof body === "object"
    ) {
      body = this.createFormData(body as Record<string, unknown>);
    }

    if (
      type === ContentType.Text &&
      body &&
      body !== null &&
      typeof body !== "string"
    ) {
      body = JSON.stringify(body);
    }

    return this.instance.request({
      ...requestParams,
      headers: {
        ...(requestParams.headers || {}),
        ...(type ? { "Content-Type": type } : {}),
      },
      params: query,
      responseType: responseFormat,
      data: body,
      url: path,
    });
  };
}

/**
 * @title Ikas Panel API
 * @version 1.0.0
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  api = {
    /**
     * No description
     *
     * @tags Absences
     * @name ListAbsences
     * @request GET:/api/absences
     * @secure
     */
    listAbsences: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
        /**
         * Filtrar por fecha de ausencia
         * @format date
         */
        fecha?: string;
        /**
         * Con fecha, incluye también las ausencias posteriores; sin fecha, no modifica el listado.
         * @default false
         */
        incluir_posteriores?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: AbsenceListItem[];
        },
        void
      >({
        path: `/api/absences`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Absences
     * @name CreateAbsence
     * @request POST:/api/absences
     * @secure
     */
    createAbsence: (data: AbsenceInput, params: RequestParams = {}) =>
      this.request<Absence, void>({
        path: `/api/absences`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Absences
     * @name ShowAbsence
     * @request GET:/api/absences/{absence}
     * @secure
     */
    showAbsence: (absence: string, params: RequestParams = {}) =>
      this.request<Absence, void>({
        path: `/api/absences/${absence}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Absences
     * @name ReplaceAbsence
     * @request PUT:/api/absences/{absence}
     * @secure
     */
    replaceAbsence: (
      absence: string,
      data: AbsenceInput,
      params: RequestParams = {},
    ) =>
      this.request<Absence, void>({
        path: `/api/absences/${absence}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Absences
     * @name UpdateAbsence
     * @request PATCH:/api/absences/{absence}
     * @secure
     */
    updateAbsence: (
      absence: string,
      data: AbsenceFields,
      params: RequestParams = {},
    ) =>
      this.request<Absence, void>({
        path: `/api/absences/${absence}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Absences
     * @name DeleteAbsence
     * @request DELETE:/api/absences/{absence}
     * @secure
     */
    deleteAbsence: (absence: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/absences/${absence}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Absences
     * @name AttachCoverToAbsence
     * @summary Asocia una cobertura a una ausencia
     * @request POST:/api/absences/{absence}/cover/{cover}
     * @secure
     */
    attachCoverToAbsence: (
      absence: string,
      cover: string,
      params: RequestParams = {},
    ) =>
      this.request<
        {
          /** @format uuid */
          absence_id: string;
          /** @format uuid */
          cover_id: string;
          /** @example "2026-12-23 10:00:00" */
          created_at: string;
        },
        void
      >({
        path: `/api/absences/${absence}/cover/${cover}`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Procesa el fichero XLSM de matrículas. Hoja TUTORES (opcional, se procesa después): inserta o actualiza guardians por DIE_TUT (no cambia), vincula con el alumno por COD_ALU (= cod_alumno) y guarda DES_RELACION_TUT en la columna pivote relacion; las columnas no mapeadas se guardan en datos_adicionales del tutor; las filas sin DIE_TUT o con alumno inexistente se reportan como error. Hoja ALUMNOS: la primera fila es la cabecera; cada fila se inserta o actualiza (por cod_alumno) en students. Cabeceras mapeadas, p. ej. NOMBRE_ALU → nombre, APELLIDO_1_ALU → apellido1; el resto de columnas se guardan en datos_adicionales. La hoja MATRICULAS es opcional y se importa usando el año indicado. Solo God y Admin.
     *
     * @tags Admin
     * @name UploadMatriculas
     * @request POST:/api/admin/upload/matriculas
     * @secure
     */
    uploadMatriculas: (
      data: {
        /**
         * Fichero .xlsm o .xlsx (máx. 20 MB)
         * @format binary
         */
        file: File;
        /**
         * Identificador de un año existente
         * @example 2025
         */
        year: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          alumnos?: {
            /** Filas de datos leídas (sin contar la cabecera). Siempre = created + updated + failed + empty_rows */
            total_rows?: number;
            created?: number;
            updated?: number;
            failed?: number;
            /**
             * Tiempo de procesamiento de ALUMNOS en segundos.
             * @format double
             */
            tiempo?: number;
            /** Filas completamente vacías, omitidas */
            empty_rows?: number[];
            /** Filas cuyo cod_alumno ya apareció antes en el fichero (se cuentan como updated, no created) */
            repeated_cod_alumno?: {
              row?: number;
              cod_alumno?: number;
              first_row?: number;
            }[];
            /** Cabeceras del mapeo que no están en el Excel */
            missing_headers?: string[];
            /** Cabeceras que van a datos_adicionales */
            unmapped_headers?: string[];
            errors?: {
              /** Número de fila en Excel */
              row?: number;
              errors?: object;
            }[];
          };
          /** Resultado de la hoja TUTORES; null si el fichero no la incluye */
          tutores?: {
            total_rows?: number;
            /** Tutores nuevos */
            created?: number;
            /** Tutores existentes (mismo DIE_TUT) actualizados */
            updated?: number;
            failed?: number;
            /**
             * Tiempo de procesamiento de TUTORES en segundos.
             * @format double
             */
            tiempo?: number;
            empty_rows?: number[];
            missing_headers?: string[];
            /** Cabeceras no mapeadas ni ignoradas; se guardan en datos_adicionales */
            unmapped_headers?: string[];
            errors?: {
              row?: number;
              errors?: object;
            }[];
          } | null;
          /** Resultado de MATRICULAS; null si la hoja no existe. Las columnas no mapeadas se guardan por módulo. */
          matriculas?: {
            total_rows?: number;
            created?: number;
            updated?: number;
            failed?: number;
            /**
             * Tiempo de procesamiento de MATRICULAS en segundos.
             * @format double
             */
            tiempo?: number;
            empty_rows?: number[];
            missing_headers?: string[];
            unmapped_headers?: string[];
            errors?: object[];
          } | null;
        },
        void
      >({
        path: `/api/admin/upload/matriculas`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Authentication
     * @name Login
     * @request POST:/api/auth/login
     */
    login: (data: LoginInput, params: RequestParams = {}) =>
      this.request<AuthUser, void>({
        path: `/api/auth/login`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Authentication
     * @name CurrentUser
     * @request GET:/api/auth/me
     * @secure
     */
    currentUser: (params: RequestParams = {}) =>
      this.request<AuthUser, void>({
        path: `/api/auth/me`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Authentication
     * @name Logout
     * @request POST:/api/auth/logout
     * @secure
     */
    logout: (params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/auth/logout`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Calendars
     * @name ListCalendars
     * @request GET:/api/calendars
     * @secure
     */
    listCalendars: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Calendar[];
        },
        void
      >({
        path: `/api/calendars`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Calendars
     * @name CreateCalendar
     * @request POST:/api/calendars
     * @secure
     */
    createCalendar: (data: CalendarInput, params: RequestParams = {}) =>
      this.request<Calendar, void>({
        path: `/api/calendars`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Calendars
     * @name ShowCalendar
     * @request GET:/api/calendars/{calendar}
     * @secure
     */
    showCalendar: (calendar: number, params: RequestParams = {}) =>
      this.request<Calendar, void>({
        path: `/api/calendars/${calendar}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Calendars
     * @name ReplaceCalendar
     * @request PUT:/api/calendars/{calendar}
     * @secure
     */
    replaceCalendar: (
      calendar: number,
      data: CalendarInput,
      params: RequestParams = {},
    ) =>
      this.request<Calendar, void>({
        path: `/api/calendars/${calendar}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Calendars
     * @name UpdateCalendar
     * @request PATCH:/api/calendars/{calendar}
     * @secure
     */
    updateCalendar: (
      calendar: number,
      data: CalendarUpdate,
      params: RequestParams = {},
    ) =>
      this.request<Calendar, void>({
        path: `/api/calendars/${calendar}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Calendars
     * @name DeleteCalendar
     * @request DELETE:/api/calendars/{calendar}
     * @secure
     */
    deleteCalendar: (calendar: number, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/calendars/${calendar}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Courses
     * @name ListCourses
     * @request GET:/api/courses
     * @secure
     */
    listCourses: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Course[];
        },
        void
      >({
        path: `/api/courses`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Courses
     * @name CreateCourse
     * @request POST:/api/courses
     * @secure
     */
    createCourse: (data: CourseInput, params: RequestParams = {}) =>
      this.request<Course, void>({
        path: `/api/courses`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Courses
     * @name ShowCourse
     * @request GET:/api/courses/{course}
     * @secure
     */
    showCourse: (course: string, params: RequestParams = {}) =>
      this.request<Course, void>({
        path: `/api/courses/${course}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Courses
     * @name ReplaceCourse
     * @request PUT:/api/courses/{course}
     * @secure
     */
    replaceCourse: (
      course: string,
      data: CourseInput,
      params: RequestParams = {},
    ) =>
      this.request<Course, void>({
        path: `/api/courses/${course}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Courses
     * @name UpdateCourse
     * @request PATCH:/api/courses/{course}
     * @secure
     */
    updateCourse: (
      course: string,
      data: CourseUpdate,
      params: RequestParams = {},
    ) =>
      this.request<Course, void>({
        path: `/api/courses/${course}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Courses
     * @name DeleteCourse
     * @request DELETE:/api/courses/{course}
     * @secure
     */
    deleteCourse: (course: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/courses/${course}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Covers
     * @name ListCovers
     * @request GET:/api/covers
     * @secure
     */
    listCovers: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Cover[];
        },
        void
      >({
        path: `/api/covers`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Covers
     * @name CreateCover
     * @request POST:/api/covers
     * @secure
     */
    createCover: (data: CoverInput, params: RequestParams = {}) =>
      this.request<Cover, void>({
        path: `/api/covers`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Covers
     * @name ShowCover
     * @request GET:/api/covers/{cover}
     * @secure
     */
    showCover: (cover: string, params: RequestParams = {}) =>
      this.request<Cover, void>({
        path: `/api/covers/${cover}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Covers
     * @name ReplaceCover
     * @request PUT:/api/covers/{cover}
     * @secure
     */
    replaceCover: (
      cover: string,
      data: CoverInput,
      params: RequestParams = {},
    ) =>
      this.request<Cover, void>({
        path: `/api/covers/${cover}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Covers
     * @name UpdateCover
     * @request PATCH:/api/covers/{cover}
     * @secure
     */
    updateCover: (
      cover: string,
      data: CoverFields,
      params: RequestParams = {},
    ) =>
      this.request<Cover, void>({
        path: `/api/covers/${cover}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Covers
     * @name DeleteCover
     * @request DELETE:/api/covers/{cover}
     * @secure
     */
    deleteCover: (cover: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/covers/${cover}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Cycles
     * @name ListCycles
     * @request GET:/api/cycles
     * @secure
     */
    listCycles: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
        /**
         * Columna de ordenación; si se omite se ordena por código
         * @default "nombre"
         */
        sort_by?: "nombre";
        /** Dirección; requiere sort_by y, si se omite, se usa asc */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Cycle[];
        },
        void
      >({
        path: `/api/cycles`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Cycles
     * @name CreateCycle
     * @request POST:/api/cycles
     * @secure
     */
    createCycle: (data: CycleInput, params: RequestParams = {}) =>
      this.request<Cycle, void>({
        path: `/api/cycles`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Cycles
     * @name ShowCycle
     * @request GET:/api/cycles/{cycle}
     * @secure
     */
    showCycle: (cycle: string, params: RequestParams = {}) =>
      this.request<Cycle, void>({
        path: `/api/cycles/${cycle}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Cycles
     * @name ReplaceCycle
     * @request PUT:/api/cycles/{cycle}
     * @secure
     */
    replaceCycle: (
      cycle: string,
      data: CycleInput,
      params: RequestParams = {},
    ) =>
      this.request<Cycle, void>({
        path: `/api/cycles/${cycle}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Cycles
     * @name UpdateCycle
     * @request PATCH:/api/cycles/{cycle}
     * @secure
     */
    updateCycle: (
      cycle: string,
      data: CycleUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<Cycle, void>({
        path: `/api/cycles/${cycle}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Cycles
     * @name DeleteCycle
     * @request DELETE:/api/cycles/{cycle}
     * @secure
     */
    deleteCycle: (cycle: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/cycles/${cycle}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Cycles
     * @name ListCycleModules
     * @request GET:/api/cycles/{cycle}/modules
     * @secure
     */
    listCycleModules: (
      cycle: string,
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Module[];
        },
        void
      >({
        path: `/api/cycles/${cycle}/modules`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Enrollments
     * @name ListEnrollments
     * @request GET:/api/enrollments
     * @secure
     */
    listEnrollments: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
        /** Filtra las matrículas por año. */
        year?: number;
        /** Columna de ordenación; si se omite se ordena por indice_solicitud_matricula */
        sort_by?:
          | "year"
          | "turno"
          | "indice_solicitud_matricula"
          | "numero_solicitud_matricula"
          | "modelo_linguistico"
          | "student.apellido1"
          | "student.cod_alumno"
          | "student.documento"
          | "cycle.nombre"
          | "level.nombre";
        /** Dirección; requiere sort_by y, si se omite, se usa asc */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Enrollment[];
        },
        void
      >({
        path: `/api/enrollments`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Enrollments
     * @name CreateEnrollment
     * @request POST:/api/enrollments
     * @secure
     */
    createEnrollment: (data: EnrollmentInput, params: RequestParams = {}) =>
      this.request<Enrollment, void>({
        path: `/api/enrollments`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Enrollments
     * @name ShowEnrollment
     * @request GET:/api/enrollments/{enrollment}
     * @secure
     */
    showEnrollment: (enrollment: string, params: RequestParams = {}) =>
      this.request<Enrollment, void>({
        path: `/api/enrollments/${enrollment}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Enrollments
     * @name ReplaceEnrollment
     * @request PUT:/api/enrollments/{enrollment}
     * @secure
     */
    replaceEnrollment: (
      enrollment: string,
      data: EnrollmentInput,
      params: RequestParams = {},
    ) =>
      this.request<Enrollment, void>({
        path: `/api/enrollments/${enrollment}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Si se proporciona modules, sustituye la lista de módulos asociados.
     *
     * @tags Enrollments
     * @name UpdateEnrollment
     * @request PATCH:/api/enrollments/{enrollment}
     * @secure
     */
    updateEnrollment: (
      enrollment: string,
      data: EnrollmentUpdate,
      params: RequestParams = {},
    ) =>
      this.request<Enrollment, void>({
        path: `/api/enrollments/${enrollment}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Enrollments
     * @name DeleteEnrollment
     * @request DELETE:/api/enrollments/{enrollment}
     * @secure
     */
    deleteEnrollment: (enrollment: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/enrollments/${enrollment}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Families
     * @name ListFamilies
     * @request GET:/api/families
     * @secure
     */
    listFamilies: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
        /**
         * Columna de ordenación; por defecto nombre
         * @default "nombre"
         */
        sort_by?: "nombre" | "nombre_corto";
        /** Dirección; requiere sort_by y, si se omite, se usa asc */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Family[];
        },
        void
      >({
        path: `/api/families`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Families
     * @name CreateFamily
     * @request POST:/api/families
     * @secure
     */
    createFamily: (data: FamilyInput, params: RequestParams = {}) =>
      this.request<Family, void>({
        path: `/api/families`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Families
     * @name ShowFamily
     * @request GET:/api/families/{family}
     * @secure
     */
    showFamily: (family: string, params: RequestParams = {}) =>
      this.request<Family, void>({
        path: `/api/families/${family}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Families
     * @name ReplaceFamily
     * @request PUT:/api/families/{family}
     * @secure
     */
    replaceFamily: (
      family: string,
      data: FamilyInput,
      params: RequestParams = {},
    ) =>
      this.request<Family, void>({
        path: `/api/families/${family}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Families
     * @name UpdateFamily
     * @request PATCH:/api/families/{family}
     * @secure
     */
    updateFamily: (
      family: string,
      data: FamilyUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<Family, void>({
        path: `/api/families/${family}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Families
     * @name DeleteFamily
     * @request DELETE:/api/families/{family}
     * @secure
     */
    deleteFamily: (family: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/families/${family}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Families
     * @name ListFamilyCycles
     * @request GET:/api/families/{family}/cycles
     * @secure
     */
    listFamilyCycles: (
      family: string,
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Cycle[];
        },
        void
      >({
        path: `/api/families/${family}/cycles`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Groups
     * @name ListGroups
     * @request GET:/api/groups
     * @secure
     */
    listGroups: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
        /** Columna de ordenación; si se omite se ordena por nombre de grupo */
        sort_by?: "nombre" | "cycle.nombre";
        /** Dirección; requiere sort_by y, si se omite, se usa asc */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: GroupListItem[];
        },
        void
      >({
        path: `/api/groups`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Groups
     * @name CreateGroup
     * @request POST:/api/groups
     * @secure
     */
    createGroup: (data: GroupInput, params: RequestParams = {}) =>
      this.request<Group, void>({
        path: `/api/groups`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Groups
     * @name ShowGroup
     * @request GET:/api/groups/{group}
     * @secure
     */
    showGroup: (group: string, params: RequestParams = {}) =>
      this.request<Group, void>({
        path: `/api/groups/${group}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Groups
     * @name ReplaceGroup
     * @request PUT:/api/groups/{group}
     * @secure
     */
    replaceGroup: (
      group: string,
      data: GroupInput,
      params: RequestParams = {},
    ) =>
      this.request<Group, void>({
        path: `/api/groups/${group}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Groups
     * @name UpdateGroup
     * @request PATCH:/api/groups/{group}
     * @secure
     */
    updateGroup: (
      group: string,
      data: GroupUpdate,
      params: RequestParams = {},
    ) =>
      this.request<Group, void>({
        path: `/api/groups/${group}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Groups
     * @name DeleteGroup
     * @request DELETE:/api/groups/{group}
     * @secure
     */
    deleteGroup: (group: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/groups/${group}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Groups
     * @name ListGroupModules
     * @request GET:/api/groups/{group}/modules
     * @secure
     */
    listGroupModules: (
      group: string,
      query: {
        /** Año de las asignaciones */
        year_id: number;
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Module[];
        },
        void
      >({
        path: `/api/groups/${group}/modules`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Asigna los módulos recibidos y elimina los que el grupo tenía en ese año y no llegan en la lista. Las asignaciones de otros años no se modifican.
     *
     * @tags Groups
     * @name AttachGroupModule
     * @summary Sincroniza los módulos del grupo en un año
     * @request POST:/api/groups/{group}/modules
     * @secure
     */
    attachGroupModule: (
      group: string,
      data: GroupModuleInput,
      params: RequestParams = {},
    ) =>
      this.request<GroupModuleInput, void>({
        path: `/api/groups/${group}/modules`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guardians
     * @name ListGuardians
     * @request GET:/api/guardians
     * @secure
     */
    listGuardians: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
        /**
         * Columna de ordenación; si se omite se ordena por apellido1 y nombre
         * @default "nombre"
         */
        sort_by?: "nombre" | "apellido1" | "documento" | "die" | "pasaporte";
        /** Dirección; requiere sort_by y, si se omite, se usa asc */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Guardian[];
        },
        void
      >({
        path: `/api/guardians`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guardians
     * @name CreateGuardian
     * @request POST:/api/guardians
     * @secure
     */
    createGuardian: (data: GuardianInput, params: RequestParams = {}) =>
      this.request<Guardian, void>({
        path: `/api/guardians`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guardians
     * @name ShowGuardian
     * @request GET:/api/guardians/{guardian}
     * @secure
     */
    showGuardian: (guardian: string, params: RequestParams = {}) =>
      this.request<Guardian, void>({
        path: `/api/guardians/${guardian}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guardians
     * @name ReplaceGuardian
     * @request PUT:/api/guardians/{guardian}
     * @secure
     */
    replaceGuardian: (
      guardian: string,
      data: GuardianInput,
      params: RequestParams = {},
    ) =>
      this.request<Guardian, void>({
        path: `/api/guardians/${guardian}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Si se envía `students`, sustituye todas las relaciones del tutor con estudiantes.
     *
     * @tags Guardians
     * @name UpdateGuardian
     * @request PATCH:/api/guardians/{guardian}
     * @secure
     */
    updateGuardian: (
      guardian: string,
      data: GuardianUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<Guardian, void>({
        path: `/api/guardians/${guardian}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Guardians
     * @name DeleteGuardian
     * @request DELETE:/api/guardians/{guardian}
     * @secure
     */
    deleteGuardian: (guardian: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/guardians/${guardian}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Levels
     * @name ListLevels
     * @request GET:/api/levels
     * @secure
     */
    listLevels: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
        /**
         * Columna de ordenación; si se omite se ordena por código
         * @default "nombre"
         */
        sort_by?: "nombre";
        /** Dirección; requiere sort_by y, si se omite, se usa asc */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Level[];
        },
        void
      >({
        path: `/api/levels`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Levels
     * @name CreateLevel
     * @request POST:/api/levels
     * @secure
     */
    createLevel: (data: LevelInput, params: RequestParams = {}) =>
      this.request<Level, void>({
        path: `/api/levels`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Levels
     * @name ShowLevel
     * @request GET:/api/levels/{level}
     * @secure
     */
    showLevel: (level: string, params: RequestParams = {}) =>
      this.request<Level, void>({
        path: `/api/levels/${level}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Levels
     * @name ReplaceLevel
     * @request PUT:/api/levels/{level}
     * @secure
     */
    replaceLevel: (
      level: string,
      data: LevelInput,
      params: RequestParams = {},
    ) =>
      this.request<Level, void>({
        path: `/api/levels/${level}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Levels
     * @name UpdateLevel
     * @request PATCH:/api/levels/{level}
     * @secure
     */
    updateLevel: (
      level: string,
      data: LevelUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<Level, void>({
        path: `/api/levels/${level}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Levels
     * @name DeleteLevel
     * @request DELETE:/api/levels/{level}
     * @secure
     */
    deleteLevel: (level: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/levels/${level}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Levels
     * @name ListLevelCycles
     * @request GET:/api/levels/{level}/cycles
     * @secure
     */
    listLevelCycles: (
      level: string,
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Cycle[];
        },
        void
      >({
        path: `/api/levels/${level}/cycles`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Modules
     * @name ListModules
     * @request GET:/api/modules
     * @secure
     */
    listModules: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
        /** Columna de ordenación; si se omite se ordena por código */
        sort_by?:
          | "nombre"
          | "nombre_eus"
          | "cycle.nombre"
          | "cycle.level.nombre";
        /** Dirección; requiere sort_by y, si se omite, se usa asc */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Module[];
        },
        void
      >({
        path: `/api/modules`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Modules
     * @name CreateModule
     * @request POST:/api/modules
     * @secure
     */
    createModule: (data: ModuleInput, params: RequestParams = {}) =>
      this.request<Module, void>({
        path: `/api/modules`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Modules
     * @name ShowModule
     * @request GET:/api/modules/{module}
     * @secure
     */
    showModule: (module: string, params: RequestParams = {}) =>
      this.request<Module, void>({
        path: `/api/modules/${module}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Modules
     * @name ReplaceModule
     * @request PUT:/api/modules/{module}
     * @secure
     */
    replaceModule: (
      module: string,
      data: ModuleInput,
      params: RequestParams = {},
    ) =>
      this.request<Module, void>({
        path: `/api/modules/${module}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Modules
     * @name UpdateModule
     * @request PATCH:/api/modules/{module}
     * @secure
     */
    updateModule: (
      module: string,
      data: ModuleUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<Module, void>({
        path: `/api/modules/${module}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Modules
     * @name DeleteModule
     * @request DELETE:/api/modules/{module}
     * @secure
     */
    deleteModule: (module: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/modules/${module}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name ListNotebooks
     * @request GET:/api/notebooks
     * @secure
     */
    listNotebooks: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
        user_id?: number;
        year_id?: number;
        /** Columna de ordenación; si se omite se ordena por group.nombre y module.nombre */
        sort_by?: "group.nombre" | "module.nombre";
        /** Dirección; requiere sort_by y, si se omite, se usa asc */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: NotebookListItem[];
        },
        void
      >({
        path: `/api/notebooks`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name CreateNotebook
     * @request POST:/api/notebooks
     * @secure
     */
    createNotebook: (data: NotebookInput, params: RequestParams = {}) =>
      this.request<Notebook, void>({
        path: `/api/notebooks`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name ShowNotebook
     * @request GET:/api/notebooks/{notebook}
     * @secure
     */
    showNotebook: (notebook: string, params: RequestParams = {}) =>
      this.request<NotebookListItem, void>({
        path: `/api/notebooks/${notebook}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name ReplaceNotebook
     * @request PUT:/api/notebooks/{notebook}
     * @secure
     */
    replaceNotebook: (
      notebook: string,
      data: NotebookInput,
      params: RequestParams = {},
    ) =>
      this.request<Notebook, void>({
        path: `/api/notebooks/${notebook}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name UpdateNotebook
     * @request PATCH:/api/notebooks/{notebook}
     * @secure
     */
    updateNotebook: (
      notebook: string,
      data: NotebookUpdate,
      params: RequestParams = {},
    ) =>
      this.request<Notebook, void>({
        path: `/api/notebooks/${notebook}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name DeleteNotebook
     * @request DELETE:/api/notebooks/{notebook}
     * @secure
     */
    deleteNotebook: (notebook: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/notebooks/${notebook}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name ShowNotebookCalendar
     * @request GET:/api/notebook/{notebook}/calendar
     * @secure
     */
    showNotebookCalendar: (notebook: string, params: RequestParams = {}) =>
      this.request<
        {
          /** Fechas sin clase y periodos de vacaciones, sin duplicados */
          noclass: (
            | string
            | {
                /** @format date */
                inicio?: string;
                /** @format date */
                fin?: string;
              }
          )[];
          level: string[];
        },
        void
      >({
        path: `/api/notebook/${notebook}/calendar`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name ListNotebookStudents
     * @request GET:/api/notebooks/{notebook}/students
     * @secure
     */
    listNotebookStudents: (notebook: string, params: RequestParams = {}) =>
      this.request<
        {
          /** @format uuid */
          id: string;
          nombre: string;
          apellido1: string;
          apellido2: string | null;
          /**
           * ID del curso del grupo
           * @format uuid
           */
          group_course_id: string;
          /** Nombre del curso del grupo */
          group_course_nombre: string;
          /**
           * ID del curso de la matrícula del módulo
           * @format uuid
           */
          course_id: string | null;
        }[],
        void
      >({
        path: `/api/notebooks/${notebook}/students`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name ListNotebookStudentsAttendance
     * @request GET:/api/notebooks/{notebook}/students/attendance
     * @secure
     */
    listNotebookStudentsAttendance: (
      notebook: string,
      params: RequestParams = {},
    ) =>
      this.request<NotebookStudentsAttendanceItem[], void>({
        path: `/api/notebooks/${notebook}/students/attendance`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name ShowNotebookStudentAttendance
     * @request GET:/api/notebooks/{notebook}/student/{student}/attendance
     * @secure
     */
    showNotebookStudentAttendance: (
      notebook: string,
      student: string,
      params: RequestParams = {},
    ) =>
      this.request<NotebookStudentAttendance, void>({
        path: `/api/notebooks/${notebook}/student/${student}/attendance`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Sustituye todo el array attendance. Obtén el array y ETag con GET, conserva los registros necesarios y envía el array completo con If-Match. Si hay conflicto, vuelve a cargar los datos.
     *
     * @tags Notebooks
     * @name UpdateNotebookStudentAttendance
     * @request PUT:/api/notebooks/{notebook}/student/{student}/attendance
     * @secure
     */
    updateNotebookStudentAttendance: (
      notebook: string,
      student: string,
      data: NotebookStudentAttendance,
      params: RequestParams = {},
    ) =>
      this.request<NotebookStudentAttendance, void>({
        path: `/api/notebooks/${notebook}/student/${student}/attendance`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Notebooks
     * @name ListNotebookLessondays
     * @request GET:/api/notebooks/{notebook}/lessondays
     * @secure
     */
    listNotebookLessondays: (
      notebook: string,
      query?: {
        evaluation?: "e1" | "e2" | "e3";
      },
      params: RequestParams = {},
    ) =>
      this.request<NotebookLessonday[], void>({
        path: `/api/notebooks/${notebook}/lessondays`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Crea con If-None-Match: * o sustituye con If-Match y un ETag fuerte obtenido de GET o PUT. La fecha es única por cuaderno; al actualizar se puede cambiar su evaluación. Se requiere exactamente una cabecera condicional.
     *
     * @tags Notebooks
     * @name PutNotebookLessonday
     * @request PUT:/api/notebooks/{notebook}/lessondays/{evaluation}/{date}
     * @secure
     */
    putNotebookLessonday: (
      notebook: string,
      evaluation: "e1" | "e2" | "e3",
      date: string,
      data: {
        /** Cualquier valor JSON o null */
        lessonday:
          | object
          | null
          | any[]
          | null
          | string
          | null
          | number
          | null
          | boolean
          | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<NotebookLessonday, void>({
        path: `/api/notebooks/${notebook}/lessondays/${evaluation}/${date}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Students
     * @name ListStudents
     * @request GET:/api/students
     * @secure
     */
    listStudents: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
        /**
         * Columna de ordenación; si se omite se ordena por id
         * @default "cod_alumno"
         */
        sort_by?:
          | "cod_alumno"
          | "nombre"
          | "apellido1"
          | "documento"
          | "email"
          | "numero_ss"
          | "die"
          | "pasaporte";
        /** Dirección; requiere sort_by y, si se omite, se usa asc */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Student[];
        },
        void
      >({
        path: `/api/students`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Students
     * @name CreateStudent
     * @request POST:/api/students
     * @secure
     */
    createStudent: (data: StudentInput, params: RequestParams = {}) =>
      this.request<Student, void>({
        path: `/api/students`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Students
     * @name SearchStudents
     * @request GET:/api/students/search
     * @secure
     */
    searchStudents: (
      query: {
        /**
         * Texto a buscar en los datos identificativos y de contacto
         * @maxLength 255
         */
        q: string;
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
        sort_by?:
          | "cod_alumno"
          | "nombre"
          | "apellido1"
          | "documento"
          | "email"
          | "numero_ss"
          | "die"
          | "pasaporte";
        /** Requiere sort_by */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Student[];
        },
        void
      >({
        path: `/api/students/search`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Students
     * @name ShowStudent
     * @request GET:/api/students/{student}
     * @secure
     */
    showStudent: (student: string, params: RequestParams = {}) =>
      this.request<Student, void>({
        path: `/api/students/${student}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Students
     * @name ReplaceStudent
     * @request PUT:/api/students/{student}
     * @secure
     */
    replaceStudent: (
      student: string,
      data: StudentInput,
      params: RequestParams = {},
    ) =>
      this.request<Student, void>({
        path: `/api/students/${student}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Students
     * @name UpdateStudent
     * @request PATCH:/api/students/{student}
     * @secure
     */
    updateStudent: (
      student: string,
      data: StudentUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<Student, void>({
        path: `/api/students/${student}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Students
     * @name DeleteStudent
     * @request DELETE:/api/students/{student}
     * @secure
     */
    deleteStudent: (student: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/students/${student}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Students
     * @name ListStudentGuardians
     * @request GET:/api/students/{student}/guardians
     * @secure
     */
    listStudentGuardians: (student: string, params: RequestParams = {}) =>
      this.request<GuardianWithRelation[], void>({
        path: `/api/students/${student}/guardians`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Students, Enrollments
     * @name ListStudentEnrollments
     * @request GET:/api/students/{student}/enrollments
     * @secure
     */
    listStudentEnrollments: (
      student: string,
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
        /** Orden por año; descendente si se omite. */
        sort_direction?: "asc" | "desc";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: StudentEnrollment[];
        },
        void
      >({
        path: `/api/students/${student}/enrollments`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Teaching modes
     * @name ListTeachingModes
     * @request GET:/api/teaching-modes
     * @secure
     */
    listTeachingModes: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /** @min 1 */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: TeachingMode[];
        },
        void
      >({
        path: `/api/teaching-modes`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Teaching modes
     * @name CreateTeachingMode
     * @request POST:/api/teaching-modes
     * @secure
     */
    createTeachingMode: (data: TeachingModeInput, params: RequestParams = {}) =>
      this.request<TeachingMode, void>({
        path: `/api/teaching-modes`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Teaching modes
     * @name ShowTeachingMode
     * @request GET:/api/teaching-modes/{teaching_mode}
     * @secure
     */
    showTeachingMode: (teachingMode: string, params: RequestParams = {}) =>
      this.request<TeachingMode, void>({
        path: `/api/teaching-modes/${teachingMode}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Teaching modes
     * @name ReplaceTeachingMode
     * @request PUT:/api/teaching-modes/{teaching_mode}
     * @secure
     */
    replaceTeachingMode: (
      teachingMode: string,
      data: TeachingModeInput,
      params: RequestParams = {},
    ) =>
      this.request<TeachingMode, void>({
        path: `/api/teaching-modes/${teachingMode}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Teaching modes
     * @name UpdateTeachingMode
     * @request PATCH:/api/teaching-modes/{teaching_mode}
     * @secure
     */
    updateTeachingMode: (
      teachingMode: string,
      data: TeachingModeUpdate,
      params: RequestParams = {},
    ) =>
      this.request<TeachingMode, void>({
        path: `/api/teaching-modes/${teachingMode}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Teaching modes
     * @name DeleteTeachingMode
     * @request DELETE:/api/teaching-modes/{teaching_mode}
     * @secure
     */
    deleteTeachingMode: (teachingMode: string, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/teaching-modes/${teachingMode}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Access control
     * @name ListUsers
     * @request GET:/api/users
     * @secure
     */
    listUsers: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: AccessUser[];
        },
        void
      >({
        path: `/api/users`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Access control
     * @name ListRoles
     * @request GET:/api/roles
     * @secure
     */
    listRoles: (params: RequestParams = {}) =>
      this.request<AccessRole[], void>({
        path: `/api/roles`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Access control
     * @name ListPermissions
     * @request GET:/api/permissions
     * @secure
     */
    listPermissions: (params: RequestParams = {}) =>
      this.request<string[], void>({
        path: `/api/permissions`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Access control
     * @name UpdateUserRoles
     * @request PUT:/api/users/{user}/roles
     * @secure
     */
    updateUserRoles: (
      user: number,
      data: UpdateUserRolesInput,
      params: RequestParams = {},
    ) =>
      this.request<AccessUser, void>({
        path: `/api/users/${user}/roles`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Access control
     * @name UpdateUserPermissions
     * @request PUT:/api/users/{user}/permissions
     * @secure
     */
    updateUserPermissions: (
      user: number,
      data: UpdateUserPermissionsInput,
      params: RequestParams = {},
    ) =>
      this.request<AccessUser, void>({
        path: `/api/users/${user}/permissions`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Years
     * @name ListYears
     * @request GET:/api/years
     * @secure
     */
    listYears: (
      query?: {
        /**
         * Resultados por página
         * @min 1
         * @max 200
         * @default 50
         */
        per_page?: number;
        /**
         * @min 1
         * @default 1
         */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        Pagination & {
          data: Year[];
        },
        void
      >({
        path: `/api/years`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Years
     * @name CreateYear
     * @request POST:/api/years
     * @secure
     */
    createYear: (data: YearInput, params: RequestParams = {}) =>
      this.request<Year, void>({
        path: `/api/years`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Years
     * @name ShowYear
     * @request GET:/api/years/{year}
     * @secure
     */
    showYear: (year: number, params: RequestParams = {}) =>
      this.request<Year, void>({
        path: `/api/years/${year}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Years
     * @name ReplaceYear
     * @request PUT:/api/years/{year}
     * @secure
     */
    replaceYear: (
      year: number,
      data: YearUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<Year, void>({
        path: `/api/years/${year}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Years
     * @name UpdateYear
     * @request PATCH:/api/years/{year}
     * @secure
     */
    updateYear: (
      year: number,
      data: YearUpdateInput,
      params: RequestParams = {},
    ) =>
      this.request<Year, void>({
        path: `/api/years/${year}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Years
     * @name DeleteYear
     * @request DELETE:/api/years/{year}
     * @secure
     */
    deleteYear: (year: number, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/years/${year}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Years
     * @name ShowActiveYear
     * @request GET:/api/years/active
     * @secure
     */
    showActiveYear: (params: RequestParams = {}) =>
      this.request<Year, void>({
        path: `/api/years/active`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Pone activo = false en todos los años y activo = true en el indicado, en una transacción.
     *
     * @tags Years
     * @name ActivateYear
     * @request POST:/api/years/{year}/active
     * @secure
     */
    activateYear: (year: number, params: RequestParams = {}) =>
      this.request<Year, void>({
        path: `/api/years/${year}/active`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),
  };
}
