export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

type ConsultationDraftRpcRow = {
  id: string
  customer_id: string
  service_key: string
  offer_key: string
  offer_type: string
  service_name_snapshot: string
  offer_name_snapshot: string
  catalogue_version: string
  selection_snapshot: Json
  business_context: Json | null
  business_context_schema_version: number
  revision: number
  saved_at: string
  state: string
  created_at: string
  updated_at: string
  approved_at: string | null
  approved_revision: number | null
}

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_memberships: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          role: "owner"
          user_id: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
      admin_activity_log: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          id: string
          metadata: Json
          resource_id: string | null
          resource_type: string
        }
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          id?: string
          metadata?: Json
          resource_id?: string | null
          resource_type: string
        }
        Update: never
        Relationships: []
      }
      customer_reviews: {
        Row: {
          author_name: string
          body: string
          created_at: string
          customer_id: string
          id: string
          links: string[]
          photo_paths: string[]
          project_id: string
          status: "pending" | "approved" | "rejected"
          moderated_at: string | null
        }
        Insert: {
          author_name: string
          body: string
          created_at?: string
          customer_id: string
          id?: string
          links?: string[]
          photo_paths?: string[]
          project_id: string
          status?: "pending" | "approved" | "rejected"
          moderated_at?: string | null
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          customer_id?: string
          id?: string
          links?: string[]
          photo_paths?: string[]
          project_id?: string
          status?: "pending" | "approved" | "rejected"
          moderated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          display_name: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          id: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
        }
        Relationships: []
      }
      social_accounts: {
        Row: {
          account_name: string
          id: string
          platform: string
          status: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
      project_status_history: {
        Row: {
          actor_type: string
          actor_user_id: string | null
          changed_at: string
          from_status: string | null
          id: string
          project_id: string
          to_status: string
        }
        ComputedFields: never
        Insert: {
          actor_type: string
          actor_user_id?: string | null
          changed_at?: string
          from_status?: string | null
          id?: string
          project_id: string
          to_status: string
        }
        Update: {
          actor_type?: string
          actor_user_id?: string | null
          changed_at?: string
          from_status?: string | null
          id?: string
          project_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_status_history_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_conversations: {
        Row: Record<string, Json | undefined> & { id: string }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: []
      }
      ai_messages: {
        Row: Record<string, Json | undefined> & {
          id: string
          conversation_id: string
        }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: []
      }
      ai_usage: {
        Row: Record<string, Json | undefined>
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: []
      }
      consultation_drafts: {
        Row: {
          abandoned_at: string | null
          approved_at: string | null
          approved_by: string | null
          approved_revision: number | null
          business_context: Json | null
          business_context_schema_version: number
          catalogue_version: string
          created_at: string
          customer_id: string
          id: string
          offer_key: string
          offer_name_snapshot: string
          offer_type: string
          revision: number
          saved_at: string
          selection_snapshot: Json
          service_key: string
          service_name_snapshot: string
          start_request_fingerprint: string | null
          start_request_id: string | null
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: []
      }
      projects: {
        Row: {
          business_context: Json | null
          business_context_schema_version: number | null
          catalogue_version: string
          created_at: string
          customer_id: string
          id: string
          idempotency_key: string
          offer_key: string
          offer_name_snapshot: string
          offer_type: string
          request_fingerprint: string
          selection_snapshot: NonNullable<Json>
          service_key: string
          service_name_snapshot: string
          source_draft_id: string | null
          status: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_context?: Json | null
          business_context_schema_version?: number | null
          catalogue_version: string
          created_at?: string
          customer_id: string
          id?: string
          idempotency_key: string
          offer_key: string
          offer_name_snapshot: string
          offer_type: string
          request_fingerprint: string
          selection_snapshot: NonNullable<Json>
          service_key: string
          service_name_snapshot: string
          source_draft_id?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          business_context?: Json | null
          business_context_schema_version?: number | null
          catalogue_version?: string
          created_at?: string
          customer_id?: string
          id?: string
          idempotency_key?: string
          offer_key?: string
          offer_name_snapshot?: string
          offer_type?: string
          request_fingerprint?: string
          selection_snapshot?: NonNullable<Json>
          service_key?: string
          service_name_snapshot?: string
          source_draft_id?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_source_draft_id_fkey"
            columns: ["source_draft_id"]
            isOneToOne: false
            referencedRelation: "consultation_drafts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      save_consultation_draft: {
        Args: {
          p_business_context: Json
          p_business_context_schema_version: number
          p_draft_id: string
          p_expected_revision: number
        }
        Returns: Array<{
          business_context_schema_version: number
          draft_id: string
          revision: number
          saved_at: string
        }>
      }
      server_create_or_resume_consultation_draft: {
        Args: {
          p_catalogue_version: string
          p_customer_id: string
          p_offer_key: string
          p_offer_name_snapshot: string
          p_offer_type: string
          p_request_id: string | null
          p_selection_snapshot: Json
          p_service_key: string
          p_service_name_snapshot: string
          p_start_new: boolean
        }
        Returns: ConsultationDraftRpcRow[]
      }
      submit_consultation_draft: {
        Args: {
          p_approved: boolean
          p_draft_id: string
          p_expected_revision: number
        }
        Returns: Array<{
          approved_revision: number
          project_id: string
          source_draft_id: string
          status: string
          submitted_at: string
        }>
      }
      admin_ai_usage_page: {
        Args: {
          p_limit: number
          p_offset: number
        }
        Returns: Array<{
          usage_rows: Json
          total_count: number
        }>
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
