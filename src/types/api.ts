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

export interface LoginInput {
  /** @format email */
  email: string;
  /** @format password */
  password: string;
}

export interface AuthUser {
  id: number;
  name: string;
  /** @format email */
  email: string;
  roles: string[];
  permissions: string[];
}

export interface AccessUser {
  id: number;
  name: string;
  /** @format email */
  email: string;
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
  tipo_documento: "dni" | "otro" | "permiso residencia";
  documento: string;
  sexo: "varon" | "mujer";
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
  tipo_documento: "dni" | "otro" | "permiso residencia";
  documento: string;
  sexo: "varon" | "mujer";
  datos_adicionales?: StudentAdditionalData | null;
}

export interface StudentUpdateInput {
  nombre?: string;
  apellido1?: string;
  apellido2?: string | null;
  /** @format date */
  fecha_nacimiento?: string;
  cod_alumno?: number;
  tipo_documento?: "dni" | "otro" | "permiso residencia";
  documento?: string;
  sexo?: "varon" | "mujer";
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
  telefono1?: string | null;
  telefono2?: string | null;
  /** @format email */
  email?: string | null;
  /** @format email */
  email_ikasgunea?: string | null;
  idioma_correspondencia?: "Castellano" | "Euskera" | "Bilingüe" | null;
  numero_seguridadsocial?: string | null;
  die?: string | null;
  pasaporte?: string | null;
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

export interface Cycle {
  /** @format uuid */
  id: string;
  codigo: number;
  nombre: string;
  /** @format uuid */
  family_id: string;
  /** @format uuid */
  level_id: string;
  family: Family;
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
  family_id: string;
  /** @format uuid */
  level_id: string;
}

export interface CycleUpdateInput {
  codigo?: number;
  nombre?: string;
  /** @format uuid */
  family_id?: string;
  /** @format uuid */
  level_id?: string;
}

export interface Module {
  /** @format uuid */
  id: string;
  codigo: number;
  nombre: string;
  nombre_eus: string;
  /** @format uuid */
  cycle_id: string;
  cycle: Cycle;
  /** @format date-time */
  created_at?: string;
  /** @format date-time */
  updated_at?: string;
}

export interface ModuleInput {
  codigo: number;
  nombre: string;
  nombre_eus: string;
  /** @format uuid */
  cycle_id: string;
}

export interface ModuleUpdateInput {
  codigo?: number;
  nombre?: string;
  nombre_eus?: string;
  /** @format uuid */
  cycle_id?: string;
}

export type QueryParamsType = Record<string | number, any>;
export type ResponseFormat = keyof Omit<Body, "body" | "bodyUsed">;

export interface FullRequestParams extends Omit<RequestInit, "body"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseFormat;
  /** request body */
  body?: unknown;
  /** base url */
  baseUrl?: string;
  /** request cancellation token */
  cancelToken?: CancelToken;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown> {
  baseUrl?: string;
  baseApiParams?: Omit<RequestParams, "baseUrl" | "cancelToken" | "signal">;
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<RequestParams | void> | RequestParams | void;
  customFetch?: typeof fetch;
}

export interface HttpResponse<D extends unknown, E extends unknown = unknown>
  extends Response {
  data: D;
  error: E;
}

type CancelToken = Symbol | string | number;

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public baseUrl: string = "";
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private abortControllers = new Map<CancelToken, AbortController>();
  private customFetch = (...fetchParams: Parameters<typeof fetch>) =>
    fetch(...fetchParams);

  private baseApiParams: RequestParams = {
    credentials: "same-origin",
    headers: {},
    redirect: "follow",
    referrerPolicy: "no-referrer",
  };

  constructor(apiConfig: ApiConfig<SecurityDataType> = {}) {
    Object.assign(this, apiConfig);
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected encodeQueryParam(key: string, value: any) {
    const encodedKey = encodeURIComponent(key);
    return `${encodedKey}=${encodeURIComponent(typeof value === "number" ? value : `${value}`)}`;
  }

  protected addQueryParam(query: QueryParamsType, key: string) {
    return this.encodeQueryParam(key, query[key]);
  }

  protected addArrayQueryParam(query: QueryParamsType, key: string) {
    const value = query[key];
    return value.map((v: any) => this.encodeQueryParam(key, v)).join("&");
  }

  protected toQueryString(rawQuery?: QueryParamsType): string {
    const query = rawQuery || {};
    const keys = Object.keys(query).filter(
      (key) => "undefined" !== typeof query[key],
    );
    return keys
      .map((key) =>
        Array.isArray(query[key])
          ? this.addArrayQueryParam(query, key)
          : this.addQueryParam(query, key),
      )
      .join("&");
  }

  protected addQueryParams(rawQuery?: QueryParamsType): string {
    const queryString = this.toQueryString(rawQuery);
    return queryString ? `?${queryString}` : "";
  }

  private contentFormatters: Record<ContentType, (input: any) => any> = {
    [ContentType.Json]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.JsonApi]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.Text]: (input: any) =>
      input !== null && typeof input !== "string"
        ? JSON.stringify(input)
        : input,
    [ContentType.FormData]: (input: any) => {
      if (input instanceof FormData) {
        return input;
      }

      return Object.keys(input || {}).reduce((formData, key) => {
        const property = input[key];
        formData.append(
          key,
          property instanceof Blob
            ? property
            : typeof property === "object" && property !== null
              ? JSON.stringify(property)
              : `${property}`,
        );
        return formData;
      }, new FormData());
    },
    [ContentType.UrlEncoded]: (input: any) => this.toQueryString(input),
  };

  protected mergeRequestParams(
    params1: RequestParams,
    params2?: RequestParams,
  ): RequestParams {
    return {
      ...this.baseApiParams,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...(this.baseApiParams.headers || {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected createAbortSignal = (
    cancelToken: CancelToken,
  ): AbortSignal | undefined => {
    if (this.abortControllers.has(cancelToken)) {
      const abortController = this.abortControllers.get(cancelToken);
      if (abortController) {
        return abortController.signal;
      }
      return void 0;
    }

    const abortController = new AbortController();
    this.abortControllers.set(cancelToken, abortController);
    return abortController.signal;
  };

  public abortRequest = (cancelToken: CancelToken) => {
    const abortController = this.abortControllers.get(cancelToken);

    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(cancelToken);
    }
  };

  public request = async <T = any, E = any>({
    body,
    secure,
    path,
    type,
    query,
    format,
    baseUrl,
    cancelToken,
    ...params
  }: FullRequestParams): Promise<HttpResponse<T, E>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.baseApiParams.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const queryString = query && this.toQueryString(query);
    const payloadFormatter = this.contentFormatters[type || ContentType.Json];
    const responseFormat = format || requestParams.format;

    return this.customFetch(
      `${baseUrl || this.baseUrl || ""}${path}${queryString ? `?${queryString}` : ""}`,
      {
        ...requestParams,
        headers: {
          ...(requestParams.headers || {}),
          ...(type && type !== ContentType.FormData
            ? { "Content-Type": type }
            : {}),
        },
        signal:
          (cancelToken
            ? this.createAbortSignal(cancelToken)
            : requestParams.signal) || null,
        body:
          typeof body === "undefined" || body === null
            ? null
            : payloadFormatter(body),
      },
    ).then(async (response) => {
      const r = response as HttpResponse<T, E>;
      r.data = null as unknown as T;
      r.error = null as unknown as E;

      const responseToParse = responseFormat ? response.clone() : response;
      const data = !responseFormat
        ? r
        : await responseToParse[responseFormat]()
            .then((data) => {
              if (r.ok) {
                r.data = data;
              } else {
                r.error = data;
              }
              return r;
            })
            .catch((e) => {
              r.error = e;
              return r;
            });

      if (cancelToken) {
        this.abortControllers.delete(cancelToken);
      }

      if (!response.ok) throw data;
      return data;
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
     * @tags Cycles
     * @name ListCycles
     * @request GET:/api/cycles
     * @secure
     */
    listCycles: (
      query?: {
        /**
         * Resultados por página (entre 1 y 100; por defecto 15)
         * @min 1
         * @max 100
         * @default 15
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          data?: Cycle[];
          links?: object[];
          current_page?: number;
          per_page?: number;
          total?: number;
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
         * @min 1
         * @max 100
         * @default 15
         */
        per_page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          data?: Module[];
          links?: object[];
          current_page?: number;
          per_page?: number;
          total?: number;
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
     * @tags Families
     * @name ListFamilies
     * @request GET:/api/families
     * @secure
     */
    listFamilies: (
      query?: {
        /**
         * Resultados por página (entre 1 y 100; por defecto 15)
         * @min 1
         * @max 100
         * @default 15
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          data?: Family[];
          links?: object[];
          current_page?: number;
          per_page?: number;
          total?: number;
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
         * @min 1
         * @max 100
         * @default 15
         */
        per_page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          data?: Cycle[];
          links?: object[];
          current_page?: number;
          per_page?: number;
          total?: number;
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
     * @tags Levels
     * @name ListLevels
     * @request GET:/api/levels
     * @secure
     */
    listLevels: (
      query?: {
        /**
         * Resultados por página (entre 1 y 100; por defecto 15)
         * @min 1
         * @max 100
         * @default 15
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          data?: Level[];
          links?: object[];
          current_page?: number;
          per_page?: number;
          total?: number;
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
         * @min 1
         * @max 100
         * @default 15
         */
        per_page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          data?: Cycle[];
          links?: object[];
          current_page?: number;
          per_page?: number;
          total?: number;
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
         * Resultados por página (entre 1 y 100; por defecto 15)
         * @min 1
         * @max 100
         * @default 15
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          data?: Module[];
          links?: object[];
          current_page?: number;
          per_page?: number;
          total?: number;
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
     * @tags Students
     * @name ListStudents
     * @request GET:/api/students
     * @secure
     */
    listStudents: (
      query?: {
        /**
         * Resultados por página (entre 1 y 100; por defecto 15)
         * @min 1
         * @max 100
         * @default 15
         */
        per_page?: number;
        /**
         * Número de página
         * @min 1
         * @default 1
         */
        page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          data?: Student[];
          links?: object[];
          current_page?: number;
          per_page?: number;
          total?: number;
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
     * @tags Access control
     * @name ListUsers
     * @request GET:/api/users
     * @secure
     */
    listUsers: (params: RequestParams = {}) =>
      this.request<
        {
          data?: AccessUser[];
          current_page?: number;
          per_page?: number;
          total?: number;
        },
        void
      >({
        path: `/api/users`,
        method: "GET",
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
  };
}
