
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "addresses": {
                  Row: {
                    "created_at": string,"directions": string | null,"ext_number": string | null,"id": string,"int_number": string | null,"is_default": boolean,"label": string | null,"location": unknown,"municipality": string,"neighborhood": string | null,"postal_code": string,"state": string,"street": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"directions"?: string | null,"ext_number"?: string | null,"id"?: string,"int_number"?: string | null,"is_default"?: boolean,"label"?: string | null,"location": unknown,"municipality": string,"neighborhood"?: string | null,"postal_code": string,"state": string,"street": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"directions"?: string | null,"ext_number"?: string | null,"id"?: string,"int_number"?: string | null,"is_default"?: boolean,"label"?: string | null,"location"?: unknown,"municipality"?: string,"neighborhood"?: string | null,"postal_code"?: string,"state"?: string,"street"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "addresses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "addresses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"app_config": {
                  Row: {
                    "documentos_opcionales": boolean,"expo_push_url": string,"id": boolean,"push_desde_base": boolean,"registro_sin_verificacion": boolean,"requiere_invitacion": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "documentos_opcionales"?: boolean,"expo_push_url"?: string,"id"?: boolean,"push_desde_base"?: boolean,"registro_sin_verificacion"?: boolean,"requiere_invitacion"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "documentos_opcionales"?: boolean,"expo_push_url"?: string,"id"?: boolean,"push_desde_base"?: boolean,"registro_sin_verificacion"?: boolean,"requiere_invitacion"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"avisos": {
                  Row: {
                    "created_at": string,"cuerpo": string,"datos": NonNullable<Json>,"enviado_at": string | null,"error": string | null,"id": number,"intentos": number,"titulo": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cuerpo": string,"datos"?: NonNullable<Json>,"enviado_at"?: string | null,"error"?: string | null,"id"?: never,"intentos"?: number,"titulo": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"cuerpo"?: string,"datos"?: NonNullable<Json>,"enviado_at"?: string | null,"error"?: string | null,"id"?: never,"intentos"?: number,"titulo"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "avisos_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "avisos_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "icon": string | null,"id": number,"is_active": boolean,"name": string,"parent_id": number | null,"requires_background_check": boolean,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "icon"?: string | null,"id"?: number,"is_active"?: boolean,"name": string,"parent_id"?: number | null,"requires_background_check"?: boolean,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "icon"?: string | null,"id"?: number,"is_active"?: boolean,"name"?: string,"parent_id"?: number | null,"requires_background_check"?: boolean,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"category_keywords": {
                  Row: {
                    "category_id": number,"term": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": number,"term": string
                  }
                  Update: {
                    "category_id"?: number,"term"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "category_keywords_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"client_favorites": {
                  Row: {
                    "client_id": string,"created_at": string,"provider_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"provider_id": string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"provider_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "client_favorites_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_favorites_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_favorites_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "prestadores_por_validar"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "client_favorites_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "provider_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"codigos_invitacion": {
                  Row: {
                    "codigo": string,"creado_at": string,"creado_por": string | null,"nota": string | null,"tipo": string,"usado_at": string | null,"usado_por": string | null,"vence_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"creado_at"?: string,"creado_por"?: string | null,"nota"?: string | null,"tipo": string,"usado_at"?: string | null,"usado_por"?: string | null,"vence_at"?: string
                  }
                  Update: {
                    "codigo"?: string,"creado_at"?: string,"creado_por"?: string | null,"nota"?: string | null,"tipo"?: string,"usado_at"?: string | null,"usado_por"?: string | null,"vence_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "codigos_invitacion_usado_por_fkey"
      columns: ["usado_por"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "codigos_invitacion_usado_por_fkey"
      columns: ["usado_por"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ia_consultas": {
                  Row: {
                    "creado_at": string,"embedding": string,"modelo": string,"texto": string,"usos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_at"?: string,"embedding": string,"modelo": string,"texto": string,"usos"?: number
                  }
                  Update: {
                    "creado_at"?: string,"embedding"?: string,"modelo"?: string,"texto"?: string,"usos"?: number
                  }
                  Relationships: [
                    
                  ]
                },"ia_embeddings": {
                  Row: {
                    "actualizado_at": string,"category_id": number,"clave": string,"embedding": string,"hash": string,"modelo": string,"service_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_at"?: string,"category_id": number,"clave": string,"embedding": string,"hash": string,"modelo": string,"service_id"?: string | null
                  }
                  Update: {
                    "actualizado_at"?: string,"category_id"?: number,"clave"?: string,"embedding"?: string,"hash"?: string,"modelo"?: string,"service_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ia_embeddings_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ia_embeddings_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "provider_services"
      referencedColumns: ["id"]
    }
                  ]
                },"ia_uso": {
                  Row: {
                    "creado_at": string,"id": number,"tipo": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_at"?: string,"id"?: number,"tipo": string,"user_id": string
                  }
                  Update: {
                    "creado_at"?: string,"id"?: number,"tipo"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ia_uso_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ia_uso_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string | null,"created_at": string,"datos_ocultos": boolean,"duration_s": number | null,"id": string,"lat": number | null,"lng": number | null,"media_url": string | null,"oculto_at": string | null,"read_at": string | null,"request_id": string,"sender_id": string,"type": Database["public"]['Enums']["message_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"datos_ocultos"?: boolean,"duration_s"?: number | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"media_url"?: string | null,"oculto_at"?: string | null,"read_at"?: string | null,"request_id": string,"sender_id": string,"type"?: Database["public"]['Enums']["message_type"]
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"datos_ocultos"?: boolean,"duration_s"?: number | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"media_url"?: string | null,"oculto_at"?: string | null,"read_at"?: string | null,"request_id"?: string,"sender_id"?: string,"type"?: Database["public"]['Enums']["message_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "client_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "provider_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "trabajos_por_cerrar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderacion": {
                  Row: {
                    "autor_id": string | null,"categoria": string | null,"creado_at": string,"decidido_at": string | null,"decidido_por": string | null,"decision": string | null,"error": string | null,"estado": string,"id": number,"intentos": number,"modo": string | null,"motivo": string | null,"ref": string,"revisado_at": string | null,"tipo": string,"tomado_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "autor_id"?: string | null,"categoria"?: string | null,"creado_at"?: string,"decidido_at"?: string | null,"decidido_por"?: string | null,"decision"?: string | null,"error"?: string | null,"estado"?: string,"id"?: never,"intentos"?: number,"modo"?: string | null,"motivo"?: string | null,"ref": string,"revisado_at"?: string | null,"tipo": string,"tomado_at"?: string | null
                  }
                  Update: {
                    "autor_id"?: string | null,"categoria"?: string | null,"creado_at"?: string,"decidido_at"?: string | null,"decidido_por"?: string | null,"decision"?: string | null,"error"?: string | null,"estado"?: string,"id"?: never,"intentos"?: number,"modo"?: string | null,"motivo"?: string | null,"ref"?: string,"revisado_at"?: string | null,"tipo"?: string,"tomado_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderacion_autor_id_fkey"
      columns: ["autor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderacion_autor_id_fkey"
      columns: ["autor_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pines_trabajo": {
                  Row: {
                    "bloqueado_at": string | null,"created_at": string,"intentos": number,"pin_cierre": string,"pin_inicio": string,"request_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bloqueado_at"?: string | null,"created_at"?: string,"intentos"?: number,"pin_cierre": string,"pin_inicio": string,"request_id": string
                  }
                  Update: {
                    "bloqueado_at"?: string | null,"created_at"?: string,"intentos"?: number,"pin_cierre"?: string,"pin_inicio"?: string,"request_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pines_trabajo_request_id_fkey"
      columns: ["request_id"]
isOneToOne: true
      referencedRelation: "client_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pines_trabajo_request_id_fkey"
      columns: ["request_id"]
isOneToOne: true
      referencedRelation: "provider_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pines_trabajo_request_id_fkey"
      columns: ["request_id"]
isOneToOne: true
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pines_trabajo_request_id_fkey"
      columns: ["request_id"]
isOneToOne: true
      referencedRelation: "trabajos_por_cerrar"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"deleted_at": string | null,"email": string | null,"full_name": string,"id": string,"is_admin": boolean,"phone": string | null,"terms_accepted_at": string | null,"terms_version": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"full_name": string,"id": string,"is_admin"?: boolean,"phone"?: string | null,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"full_name"?: string,"id"?: string,"is_admin"?: boolean,"phone"?: string | null,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"provider_availability": {
                  Row: {
                    "end_time": string,"provider_id": string,"start_time": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "end_time": string,"provider_id": string,"start_time": string,"weekday": number
                  }
                  Update: {
                    "end_time"?: string,"provider_id"?: string,"start_time"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "provider_availability_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "prestadores_por_validar"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "provider_availability_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "provider_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"provider_credentials": {
                  Row: {
                    "created_at": string,"id": string,"institution": string | null,"provider_id": string,"reviewed_at": string | null,"status": Database["public"]['Enums']["verification_status"],"storage_path": string | null,"title": string,"year": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"institution"?: string | null,"provider_id": string,"reviewed_at"?: string | null,"status"?: Database["public"]['Enums']["verification_status"],"storage_path"?: string | null,"title": string,"year"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"institution"?: string | null,"provider_id"?: string,"reviewed_at"?: string | null,"status"?: Database["public"]['Enums']["verification_status"],"storage_path"?: string | null,"title"?: string,"year"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "provider_credentials_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "prestadores_por_validar"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "provider_credentials_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "provider_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"provider_media": {
                  Row: {
                    "caption": string | null,"id": string,"provider_id": string,"sort_order": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string | null,"id"?: string,"provider_id": string,"sort_order"?: number,"storage_path": string
                  }
                  Update: {
                    "caption"?: string | null,"id"?: string,"provider_id"?: string,"sort_order"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "provider_media_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "prestadores_por_validar"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "provider_media_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "provider_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"provider_profiles": {
                  Row: {
                    "avg_response_minutes": number | null,"base_location": unknown,"bio": string | null,"created_at": string,"headline": string | null,"is_available": boolean,"jobs_completed": number,"payment_methods": (Database["public"]['Enums']["payment_method"])[],"rating_avg": number,"rating_count": number,"service_radius_km": number,"submitted_at": string | null,"terms_accepted_at": string | null,"terms_version": string | null,"user_id": string,"verification_status": Database["public"]['Enums']["verification_status"],"verified_at": string | null,"years_experience": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avg_response_minutes"?: number | null,"base_location"?: unknown,"bio"?: string | null,"created_at"?: string,"headline"?: string | null,"is_available"?: boolean,"jobs_completed"?: number,"payment_methods"?: (Database["public"]['Enums']["payment_method"])[],"rating_avg"?: number,"rating_count"?: number,"service_radius_km"?: number,"submitted_at"?: string | null,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"user_id": string,"verification_status"?: Database["public"]['Enums']["verification_status"],"verified_at"?: string | null,"years_experience"?: number | null
                  }
                  Update: {
                    "avg_response_minutes"?: number | null,"base_location"?: unknown,"bio"?: string | null,"created_at"?: string,"headline"?: string | null,"is_available"?: boolean,"jobs_completed"?: number,"payment_methods"?: (Database["public"]['Enums']["payment_method"])[],"rating_avg"?: number,"rating_count"?: number,"service_radius_km"?: number,"submitted_at"?: string | null,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"user_id"?: string,"verification_status"?: Database["public"]['Enums']["verification_status"],"verified_at"?: string | null,"years_experience"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "provider_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "provider_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"provider_services": {
                  Row: {
                    "category_id": number,"description": string | null,"id": string,"is_active": boolean,"price_mxn": number | null,"price_type": Database["public"]['Enums']["price_type"],"provider_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": number,"description"?: string | null,"id"?: string,"is_active"?: boolean,"price_mxn"?: number | null,"price_type": Database["public"]['Enums']["price_type"],"provider_id": string,"title": string
                  }
                  Update: {
                    "category_id"?: number,"description"?: string | null,"id"?: string,"is_active"?: boolean,"price_mxn"?: number | null,"price_type"?: Database["public"]['Enums']["price_type"],"provider_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "provider_services_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "provider_services_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "prestadores_por_validar"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "provider_services_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "provider_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"provider_unavailability": {
                  Row: {
                    "all_day": boolean,"created_at": string,"ends_at": string,"id": string,"provider_id": string,"reason": string | null,"rrule": string | null,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "all_day"?: boolean,"created_at"?: string,"ends_at": string,"id"?: string,"provider_id": string,"reason"?: string | null,"rrule"?: string | null,"starts_at": string
                  }
                  Update: {
                    "all_day"?: boolean,"created_at"?: string,"ends_at"?: string,"id"?: string,"provider_id"?: string,"reason"?: string | null,"rrule"?: string | null,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "provider_unavailability_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "prestadores_por_validar"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "provider_unavailability_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "provider_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"push_envios": {
                  Row: {
                    "created_at": string,"http_id": number,"mensajes": NonNullable<Json>,"resultado": string | null,"revisado_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"http_id": number,"mensajes": NonNullable<Json>,"resultado"?: string | null,"revisado_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"http_id"?: number,"mensajes"?: NonNullable<Json>,"resultado"?: string | null,"revisado_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"push_tokens": {
                  Row: {
                    "platform": string,"token": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "platform": string,"token": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "platform"?: string,"token"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "atendido_at": string | null,"atendido_por": string | null,"created_at": string,"details": string | null,"id": string,"nota_equipo": string | null,"reason": string,"reporter_id": string,"request_id": string | null,"status": string,"target_user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "atendido_at"?: string | null,"atendido_por"?: string | null,"created_at"?: string,"details"?: string | null,"id"?: string,"nota_equipo"?: string | null,"reason": string,"reporter_id": string,"request_id"?: string | null,"status"?: string,"target_user_id": string
                  }
                  Update: {
                    "atendido_at"?: string | null,"atendido_por"?: string | null,"created_at"?: string,"details"?: string | null,"id"?: string,"nota_equipo"?: string | null,"reason"?: string,"reporter_id"?: string,"request_id"?: string | null,"status"?: string,"target_user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "client_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "provider_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "trabajos_por_cerrar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"request_events": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"from_status": Database["public"]['Enums']["request_status"] | null,"id": number,"note": string | null,"request_id": string,"to_status": Database["public"]['Enums']["request_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["request_status"] | null,"id"?: number,"note"?: string | null,"request_id": string,"to_status": Database["public"]['Enums']["request_status"]
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["request_status"] | null,"id"?: number,"note"?: string | null,"request_id"?: string,"to_status"?: Database["public"]['Enums']["request_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_events_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "client_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_events_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "provider_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_events_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_events_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "trabajos_por_cerrar"
      referencedColumns: ["id"]
    }
                  ]
                },"request_media": {
                  Row: {
                    "duration_s": number | null,"id": string,"kind": Database["public"]['Enums']["media_kind"],"oculto_at": string | null,"request_id": string,"sort_order": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "duration_s"?: number | null,"id"?: string,"kind": Database["public"]['Enums']["media_kind"],"oculto_at"?: string | null,"request_id": string,"sort_order"?: number,"storage_path": string
                  }
                  Update: {
                    "duration_s"?: number | null,"id"?: string,"kind"?: Database["public"]['Enums']["media_kind"],"oculto_at"?: string | null,"request_id"?: string,"sort_order"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_media_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "client_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_media_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "provider_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_media_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_media_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "trabajos_por_cerrar"
      referencedColumns: ["id"]
    }
                  ]
                },"review_media": {
                  Row: {
                    "id": string,"oculto_at": string | null,"review_id": string,"sort_order": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"oculto_at"?: string | null,"review_id": string,"sort_order"?: number,"storage_path": string
                  }
                  Update: {
                    "id"?: string,"oculto_at"?: string | null,"review_id"?: string,"sort_order"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_media_review_id_fkey"
      columns: ["review_id"]
isOneToOne: false
      referencedRelation: "reviews"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "comentario_oculto_at": string | null,"comment": string | null,"created_at": string,"id": string,"is_public": boolean,"rating": number,"request_id": string,"reviewee_id": string,"reviewer_id": string,"tags": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "comentario_oculto_at"?: string | null,"comment"?: string | null,"created_at"?: string,"id"?: string,"is_public"?: boolean,"rating": number,"request_id": string,"reviewee_id": string,"reviewer_id": string,"tags"?: (string)[]
                  }
                  Update: {
                    "comentario_oculto_at"?: string | null,"comment"?: string | null,"created_at"?: string,"id"?: string,"is_public"?: boolean,"rating"?: number,"request_id"?: string,"reviewee_id"?: string,"reviewer_id"?: string,"tags"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "client_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "provider_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "trabajos_por_cerrar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_reviewee_id_fkey"
      columns: ["reviewee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_reviewee_id_fkey"
      columns: ["reviewee_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_reviewer_id_fkey"
      columns: ["reviewer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_reviewer_id_fkey"
      columns: ["reviewer_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"service_requests": {
                  Row: {
                    "address_id": string,"cancel_note": string | null,"cancel_reason": Database["public"]['Enums']["cancel_reason_t"] | null,"cancelled_at": string | null,"cancelled_by": string | null,"category_id": number,"cierre_avisado_at": string | null,"client_id": string,"created_at": string,"decline_reason": string | null,"description": string,"expires_at": string,"final_price_mxn": number | null,"id": string,"pago_forma": Database["public"]['Enums']["payment_method"] | null,"pago_registrado_at": string | null,"preferred_dates": (string)[],"preferred_payment_methods": (Database["public"]['Enums']["payment_method"])[],"provider_id": string,"quoted_price_mxn": number | null,"recordatorio_at": string | null,"scheduled_at": string | null,"service_id": string | null,"status": Database["public"]['Enums']["request_status"],"time_windows": (string)[],"updated_at": string,"urgency": Database["public"]['Enums']["urgency_level"],"viewed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address_id": string,"cancel_note"?: string | null,"cancel_reason"?: Database["public"]['Enums']["cancel_reason_t"] | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"category_id": number,"cierre_avisado_at"?: string | null,"client_id": string,"created_at"?: string,"decline_reason"?: string | null,"description": string,"expires_at"?: string,"final_price_mxn"?: number | null,"id"?: string,"pago_forma"?: Database["public"]['Enums']["payment_method"] | null,"pago_registrado_at"?: string | null,"preferred_dates"?: (string)[],"preferred_payment_methods"?: (Database["public"]['Enums']["payment_method"])[],"provider_id": string,"quoted_price_mxn"?: number | null,"recordatorio_at"?: string | null,"scheduled_at"?: string | null,"service_id"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"time_windows"?: (string)[],"updated_at"?: string,"urgency"?: Database["public"]['Enums']["urgency_level"],"viewed_at"?: string | null
                  }
                  Update: {
                    "address_id"?: string,"cancel_note"?: string | null,"cancel_reason"?: Database["public"]['Enums']["cancel_reason_t"] | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"category_id"?: number,"cierre_avisado_at"?: string | null,"client_id"?: string,"created_at"?: string,"decline_reason"?: string | null,"description"?: string,"expires_at"?: string,"final_price_mxn"?: number | null,"id"?: string,"pago_forma"?: Database["public"]['Enums']["payment_method"] | null,"pago_registrado_at"?: string | null,"preferred_dates"?: (string)[],"preferred_payment_methods"?: (Database["public"]['Enums']["payment_method"])[],"provider_id"?: string,"quoted_price_mxn"?: number | null,"recordatorio_at"?: string | null,"scheduled_at"?: string | null,"service_id"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"time_windows"?: (string)[],"updated_at"?: string,"urgency"?: Database["public"]['Enums']["urgency_level"],"viewed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_requests_address_id_fkey"
      columns: ["address_id"]
isOneToOne: false
      referencedRelation: "addresses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_requests_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_requests_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_requests_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_requests_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_requests_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_requests_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "prestadores_por_validar"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "service_requests_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "provider_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "service_requests_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "provider_services"
      referencedColumns: ["id"]
    }
                  ]
                },"verification_documents": {
                  Row: {
                    "created_at": string,"doc_type": string,"id": string,"kyc_reference": string | null,"notes": string | null,"provider_id": string,"reviewed_at": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["verification_status"],"storage_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"doc_type": string,"id"?: string,"kyc_reference"?: string | null,"notes"?: string | null,"provider_id": string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["verification_status"],"storage_path"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"doc_type"?: string,"id"?: string,"kyc_reference"?: string | null,"notes"?: string | null,"provider_id"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["verification_status"],"storage_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "verification_documents_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "prestadores_por_validar"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "verification_documents_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "provider_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "verification_documents_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "verification_documents_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "client_request_view": {
                  Row: {
                    "id": string | null,"provider_id": string | null,"provider_name": string | null,"provider_phone": string | null,"quoted_price_mxn": number | null,"scheduled_at": string | null,"status": Database["public"]['Enums']["request_status"] | null,"viewed_at": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "service_requests_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "prestadores_por_validar"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "service_requests_provider_id_fkey"
      columns: ["provider_id"]
isOneToOne: false
      referencedRelation: "provider_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"ia_documentos": {
                  Row: {
                    "category_id": number | null,"clave": string | null,"contenido": string | null,"service_id": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"invitaciones": {
                  Row: {
                    "codigo": string | null,"correo": string | null,"creado_at": string | null,"estado": string | null,"nota": string | null,"telefono": string | null,"tipo": string | null,"usado_at": string | null,"usado_por": string | null,"vence_at": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"metricas_beta": {
                  Row: {
                    "canceladas_por_prestador": number | null,"clientes": number | null,"clientes_que_repiten": number | null,"conversaciones_con_contacto_tapado": number | null,"cotizaciones_confirmadas": number | null,"minutos_para_responder": number | null,"pagos_registrados": number | null,"pesos_registrados": number | null,"respondidas": number | null,"semana": string | null,"solicitudes": number | null,"terminadas": number | null,"terminadas_con_pin": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"moderacion_revision": {
                  Row: {
                    "archivo": string | null,"autor": string | null,"categoria": string | null,"id": number | null,"modo": string | null,"motivo": string | null,"oculto_at": string | null,"texto": string | null,"tipo": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"prestadores_por_validar": {
                  Row: {
                    "correo": string | null,"documentos": number | null,"full_name": string | null,"oficios": string | null,"submitted_at": string | null,"telefono": string | null,"user_id": string | null,"verification_status": Database["public"]['Enums']["verification_status"] | null,"years_experience": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "provider_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "provider_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"provider_request_view": {
                  Row: {
                    "client_phone": string | null,"description": string | null,"id": string | null,"municipality": string | null,"neighborhood": string | null,"preferred_dates": (string)[] | null,"preferred_payment_methods": (Database["public"]['Enums']["payment_method"])[] | null,"status": Database["public"]['Enums']["request_status"] | null,"street": string | null,"time_windows": (string)[] | null,"urgency": Database["public"]['Enums']["urgency_level"] | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"public_profiles": {
                  Row: {
                    "avatar_url": string | null,"full_name": string | null,"id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "avatar_url"?: string | null,"full_name"?: string | null,"id"?: string | null
                         }
                        Update: {
                           "avatar_url"?: string | null,"full_name"?: string | null,"id"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"reportes_abiertos": {
                  Row: {
                    "created_at": string | null,"detalle": string | null,"id": string | null,"motivo": string | null,"reporta": string | null,"reportado": string | null,"request_id": string | null,"status": string | null,"tel_reporta": string | null,"tel_reportado": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "reports_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "client_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "provider_request_view"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "service_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "trabajos_por_cerrar"
      referencedColumns: ["id"]
    }
                  ]
                },"trabajos_por_cerrar": {
                  Row: {
                    "cliente": string | null,"id": string | null,"inicio_at": string | null,"pin_bloqueado": boolean | null,"prestador": string | null,"quoted_price_mxn": number | null,"scheduled_at": string | null,"status": Database["public"]['Enums']["request_status"] | null,"tel_cliente": string | null,"tel_prestador": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "actualizar_tiempo_respuesta":
{ Args: { "p_provider": string }; Returns: undefined
                           },
"avisar":
{ Args: { "p_cuerpo": string,"p_datos": Json,"p_titulo": string,"p_user": string }; Returns: undefined
                           },
"avisar_equipo":
{ Args: { "p_cuerpo": string,"p_datos"?: Json,"p_titulo": string }; Returns: undefined
                           },
"aviso_de_prueba":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"bandeja_prestador":
{ Args: Record<PropertyKey, never>; Returns: {
              "calificacion": number,"cancelled_by": string,"categoria": string,"client_id": string,"cliente": string,"cliente_avatar": string,"cliente_calificacion": number,"colonia": string,"created_at": string,"decline_reason": string,"description": string,"direccion": string,"distancia_km": number,"expires_at": string,"final_price_mxn": number,"formas_pago": (Database["public"]['Enums']["payment_method"])[],"fotos": (string)[],"id": string,"nota_estado": string,"precio_perfil": number,"precio_tipo": Database["public"]['Enums']["price_type"],"preferred_dates": (string)[],"quoted_price_mxn": number,"respondida_at": string,"scheduled_at": string,"servicio": string,"status": Database["public"]['Enums']["request_status"],"telefono": string,"time_windows": (string)[],"updated_at": string,"urgency": Database["public"]['Enums']["urgency_level"],"video": string,"viewed_at": string
            }[]
                           },
"buscar_prestadores":
{ Args: { "p_category"?: number,"p_ids"?: (string)[],"p_lat": number,"p_limit"?: number,"p_lng": number,"p_max_km"?: number,"p_min_rating"?: number,"p_orden"?: string,"p_solo_hoy"?: boolean }; Returns: {
              "avatar_url": string,"distance_km": number,"full_name": string,"jobs_completed": number,"oficio": string,"precio_desde": number,"precio_servicio": string,"precio_tipo": Database["public"]['Enums']["price_type"],"provider_id": string,"rating_avg": number,"rating_count": number,"years_experience": number
            }[]
                           },
"calendario_prestador":
{ Args: { "p_desde": string,"p_hasta": string }; Returns: {
              "all_day": boolean,"detalle": string,"ends_at": string,"id": string,"rrule": string,"starts_at": string,"status": Database["public"]['Enums']["request_status"],"tipo": string,"titulo": string
            }[]
                           },
"calificar_solicitud":
{ Args: { "p_comment"?: string,"p_favorito"?: boolean,"p_pago"?: number,"p_rating": number,"p_request_id": string,"p_tags"?: (string)[] }; Returns: string
                           },
"cambiar_telefono_beta":
{ Args: { "p_telefono": string }; Returns: undefined
                           },
"categorias_por_significado":
{ Args: { "p_embedding": string,"p_limite"?: number,"p_umbral"?: number }; Returns: {
              "category_id": number,"name": string,"score": number,"servicios": (string)[],"slug": string
            }[]
                           },
"cerrar_trabajo_equipo":
{ Args: { "p_estado": Database["public"]['Enums']["request_status"],"p_nota": string,"p_request_id": string }; Returns: string
                           },
"chat_info":
{ Args: { "p_request_id": string }; Returns: Json
                           },
"config_beta":
{ Args: Record<PropertyKey, never>; Returns: {
              "documentos_opcionales": boolean,
"expo_push_url": string,
"id": boolean,
"push_desde_base": boolean,
"registro_sin_verificacion": boolean,
"requiere_invitacion": boolean,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "app_config"
        isOneToOne: true
        isSetofReturn: false
      } },
"cotizar_solicitud":
{ Args: { "p_hora": string,"p_mensaje"?: string,"p_precio": number,"p_request_id": string }; Returns: {
              "address_id": string,
"cancel_note": string | null,
"cancel_reason": Database["public"]['Enums']["cancel_reason_t"] | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"category_id": number,
"cierre_avisado_at": string | null,
"client_id": string,
"created_at": string,
"decline_reason": string | null,
"description": string,
"expires_at": string,
"final_price_mxn": number | null,
"id": string,
"pago_forma": Database["public"]['Enums']["payment_method"] | null,
"pago_registrado_at": string | null,
"preferred_dates": (string)[],
"preferred_payment_methods": (Database["public"]['Enums']["payment_method"])[],
"provider_id": string,
"quoted_price_mxn": number | null,
"recordatorio_at": string | null,
"scheduled_at": string | null,
"service_id": string | null,
"status": Database["public"]['Enums']["request_status"],
"time_windows": (string)[],
"updated_at": string,
"urgency": Database["public"]['Enums']["urgency_level"],
"viewed_at": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "service_requests"
        isOneToOne: true
        isSetofReturn: false
      } },
"crear_invitaciones":
{ Args: { "p_cantidad": number,"p_dias"?: number,"p_nota"?: string,"p_tipo": string }; Returns: {
              "codigo": string,"nota": string,"tipo": string,"vence_at": string
            }[]
                           },
"encolar_moderacion":
{ Args: { "p_autor": string,"p_ref": string,"p_tipo": string }; Returns: undefined
                           },
"enviar_a_revision":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["verification_status"]
                           },
"enviar_avisos_desde_base":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"enviar_recordatorios":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"es_prestador_visible":
{ Args: { "p_provider": string }; Returns: boolean
                           },
"estado_trabajo":
{ Args: { "p_request_id": string }; Returns: Json
                           },
"etiquetas_resena":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"expire_requests":
{ Args: Record<PropertyKey, never>; Returns: {
              "address_id": string,
"cancel_note": string | null,
"cancel_reason": Database["public"]['Enums']["cancel_reason_t"] | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"category_id": number,
"cierre_avisado_at": string | null,
"client_id": string,
"created_at": string,
"decline_reason": string | null,
"description": string,
"expires_at": string,
"final_price_mxn": number | null,
"id": string,
"pago_forma": Database["public"]['Enums']["payment_method"] | null,
"pago_registrado_at": string | null,
"preferred_dates": (string)[],
"preferred_payment_methods": (Database["public"]['Enums']["payment_method"])[],
"provider_id": string,
"quoted_price_mxn": number | null,
"recordatorio_at": string | null,
"scheduled_at": string | null,
"service_id": string | null,
"status": Database["public"]['Enums']["request_status"],
"time_windows": (string)[],
"updated_at": string,
"urgency": Database["public"]['Enums']["urgency_level"],
"viewed_at": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "service_requests"
        isOneToOne: false
        isSetofReturn: true
      } },
"faltantes_alta_prestador":
{ Args: { "p_provider"?: string }; Returns: (string)[]
                           },
"home_favorites":
{ Args: Record<PropertyKey, never>; Returns: {
              "provider_id": string,"reason": string
            }[]
                           },
"ia_documentos_pendientes":
{ Args: { "p_limite"?: number,"p_modelo": string }; Returns: {
              "category_id": number,"clave": string,"contenido": string,"hash": string,"service_id": string
            }[]
                           },
"ia_limpiar_embeddings":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"ia_registrar_uso":
{ Args: { "p_limite": number,"p_tipo": string }; Returns: number
                           },
"iniciar_alta_prestador":
{ Args: { "p_terms_version": string,"p_years": number }; Returns: undefined
                           },
"iniciar_trabajo":
{ Args: { "p_pin": string,"p_request_id": string }; Returns: Json
                           },
"is_request_participant":
{ Args: { "p_folder": string }; Returns: boolean
                           },
"marcar_leidos":
{ Args: { "p_request_id": string }; Returns: number
                           },
"mark_messages_read":
{ Args: { "p_request_id": string }; Returns: undefined
                           },
"mark_request_viewed":
{ Args: { "p_request_id": string }; Returns: undefined
                           },
"match_categories":
{ Args: { "p_text": string }; Returns: {
              "category_id": number,"name": string,"score": number,"slug": string
            }[]
                           },
"mis_bloqueos":
{ Args: { "p_desde": string,"p_hasta": string }; Returns: {
              "all_day": boolean,"bloqueo_id": string,"ends_at": string,"reason": string,"rrule": string,"starts_at": string
            }[]
                           },
"mis_conversaciones":
{ Args: Record<PropertyKey, never>; Returns: {
              "actividad_at": string,"expires_at": string,"no_leidos": number,"otro_avatar": string,"otro_id": string,"otro_nombre": string,"quoted_price_mxn": number,"request_id": string,"rol": string,"scheduled_at": string,"servicio": string,"status": Database["public"]['Enums']["request_status"],"ultimo_at": string,"ultimo_duracion": number,"ultimo_mio": boolean,"ultimo_texto": string,"ultimo_tipo": Database["public"]['Enums']["message_type"]
            }[]
                           },
"mis_faltantes_alta":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"mis_no_leidos":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"mis_solicitudes":
{ Args: Record<PropertyKey, never>; Returns: {
              "cancelled_by": string,"categoria": string,"created_at": string,"decline_reason": string,"description": string,"direccion": string,"expires_at": string,"final_price_mxn": number,"id": string,"mi_calificacion": number,"nota_estado": string,"preferred_dates": (string)[],"provider_avatar": string,"provider_id": string,"provider_name": string,"quoted_price_mxn": number,"scheduled_at": string,"servicio": string,"status": Database["public"]['Enums']["request_status"],"time_windows": (string)[],"updated_at": string,"urgency": Database["public"]['Enums']["urgency_level"],"viewed_at": string
            }[]
                           },
"moderacion_error":
{ Args: { "p_error": string,"p_id": number }; Returns: undefined
                           },
"moderacion_pendientes":
{ Args: { "p_limite"?: number }; Returns: {
              "bucket": string,"id": number,"ruta": string,"texto": string,"tipo": string
            }[]
                           },
"moderacion_resolver":
{ Args: { "p_decision": string,"p_id": number }; Returns: string
                           },
"moderacion_resultado":
{ Args: { "p_categoria"?: string,"p_id": number,"p_modo"?: string,"p_motivo"?: string,"p_permitido": boolean }; Returns: string
                           },
"modo_beta":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"nombre_corto":
{ Args: { "p_user": string }; Returns: string
                           },
"normalizar_telefono":
{ Args: { "p": string }; Returns: string
                           },
"nuevo_codigo_invitacion":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"ocultar_datos_contacto":
{ Args: { "p_texto": string }; Returns: string
                           },
"ocurrencias_bloqueos":
{ Args: { "p_desde": string,"p_hasta": string,"p_provider": string }; Returns: {
              "all_day": boolean,"bloqueo_id": string,"ends_at": string,"reason": string,"rrule": string,"starts_at": string
            }[]
                           },
"olvidar_dispositivo":
{ Args: { "p_token": string }; Returns: undefined
                           },
"perfil_prestador":
{ Args: { "p_provider": string }; Returns: Json
                           },
"pin_al_azar":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"provider_busy_days":
{ Args: { "p_from": string,"p_provider": string,"p_to": string }; Returns: {
              "all_day": boolean,"day": string
            }[]
                           },
"quien_del_equipo":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"rechazar_solicitud":
{ Args: { "p_motivo": string,"p_nota"?: string,"p_request_id": string }; Returns: {
              "address_id": string,
"cancel_note": string | null,
"cancel_reason": Database["public"]['Enums']["cancel_reason_t"] | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"category_id": number,
"cierre_avisado_at": string | null,
"client_id": string,
"created_at": string,
"decline_reason": string | null,
"description": string,
"expires_at": string,
"final_price_mxn": number | null,
"id": string,
"pago_forma": Database["public"]['Enums']["payment_method"] | null,
"pago_registrado_at": string | null,
"preferred_dates": (string)[],
"preferred_payment_methods": (Database["public"]['Enums']["payment_method"])[],
"provider_id": string,
"quoted_price_mxn": number | null,
"recordatorio_at": string | null,
"scheduled_at": string | null,
"service_id": string | null,
"status": Database["public"]['Enums']["request_status"],
"time_windows": (string)[],
"updated_at": string,
"urgency": Database["public"]['Enums']["urgency_level"],
"viewed_at": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "service_requests"
        isOneToOne: true
        isSetofReturn: false
      } },
"registrar_dispositivo":
{ Args: { "p_platform": string,"p_token": string }; Returns: undefined
                           },
"registrar_pago":
{ Args: { "p_forma": Database["public"]['Enums']["payment_method"],"p_monto": number,"p_request_id": string }; Returns: undefined
                           },
"reportar":
{ Args: { "p_detalle"?: string,"p_motivo": string,"p_request_id"?: string,"p_target": string }; Returns: string
                           },
"resenas_prestador":
{ Args: { "p_limit"?: number,"p_provider": string }; Returns: {
              "autor": string,"autor_avatar": string,"comment": string,"created_at": string,"en_revision": boolean,"fotos": (string)[],"id": string,"rating": number,"servicio": string,"tags": (string)[]
            }[]
                           },
"restablecer_contrasena_equipo":
{ Args: { "p_correo": string }; Returns: string
                           },
"resumen_resenas":
{ Args: { "p_provider": string }; Returns: Json
                           },
"revisar_envios_push":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"revisar_registro_beta":
{ Args: { "p_codigo": string,"p_telefono"?: string,"p_tipo": string }; Returns: Json
                           },
"search_providers":
{ Args: { "p_category": number,"p_lat": number,"p_lng": number,"p_max_km"?: number }; Returns: {
              "distance_km": number,"from_price_mxn": number,"full_name": string,"headline": string,"provider_id": string,"rating_avg": number,"rating_count": number
            }[]
                           },
"seguimiento_solicitud":
{ Args: { "p_request_id": string }; Returns: Json
                           },
"servicios_relacionados":
{ Args: { "p_category": number }; Returns: {
              "prestadores": number,"titulo": string
            }[]
                           },
"terminar_trabajo":
{ Args: { "p_pin": string,"p_request_id": string }; Returns: Json
                           },
"transition_request":
{ Args: { "p_cancel_reason"?: Database["public"]['Enums']["cancel_reason_t"],"p_note"?: string,"p_quoted_price"?: number,"p_request_id": string,"p_scheduled_at"?: string,"p_to": Database["public"]['Enums']["request_status"] }; Returns: {
              "address_id": string,
"cancel_note": string | null,
"cancel_reason": Database["public"]['Enums']["cancel_reason_t"] | null,
"cancelled_at": string | null,
"cancelled_by": string | null,
"category_id": number,
"cierre_avisado_at": string | null,
"client_id": string,
"created_at": string,
"decline_reason": string | null,
"description": string,
"expires_at": string,
"final_price_mxn": number | null,
"id": string,
"pago_forma": Database["public"]['Enums']["payment_method"] | null,
"pago_registrado_at": string | null,
"preferred_dates": (string)[],
"preferred_payment_methods": (Database["public"]['Enums']["payment_method"])[],
"provider_id": string,
"quoted_price_mxn": number | null,
"recordatorio_at": string | null,
"scheduled_at": string | null,
"service_id": string | null,
"status": Database["public"]['Enums']["request_status"],
"time_windows": (string)[],
"updated_at": string,
"urgency": Database["public"]['Enums']["urgency_level"],
"viewed_at": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "service_requests"
        isOneToOne: true
        isSetofReturn: false
      } },
"usar_pin":
{ Args: { "p_etapa": string,"p_pin": string,"p_request_id": string }; Returns: Json
                           },
"ya_cambie_contrasena":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           }
          }
          Enums: {
            "cancel_reason_t": "resolved"|"other_provider"|"schedule"|"price"|"other","media_kind": "image"|"video","message_type": "text"|"image"|"video"|"audio"|"location","payment_method": "cash"|"card"|"transfer","price_type": "fixed"|"hourly"|"quote","request_status": "pending"|"accepted"|"declined"|"scheduled"|"in_progress"|"completed"|"cancelled"|"expired","urgency_level": "urgent"|"this_week"|"flexible","verification_status": "unverified"|"pending"|"verified"|"rejected"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "cancel_reason_t": ["resolved", "other_provider", "schedule", "price", "other"],"media_kind": ["image", "video"],"message_type": ["text", "image", "video", "audio", "location"],"payment_method": ["cash", "card", "transfer"],"price_type": ["fixed", "hourly", "quote"],"request_status": ["pending", "accepted", "declined", "scheduled", "in_progress", "completed", "cancelled", "expired"],"urgency_level": ["urgent", "this_week", "flexible"],"verification_status": ["unverified", "pending", "verified", "rejected"]
          }
        }
} as const
