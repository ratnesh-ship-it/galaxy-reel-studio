export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_activity: {
        Row: {
          action: string
          admin_email: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_id: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_email: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_type: string
        }
        Update: {
          action?: string
          admin_email?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      admin_users: {
        Row: {
          created_at: string
          email: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      brand_registrations: {
        Row: {
          budget: string | null
          company: string
          contact_person: string
          create_types: string[]
          created_at: string
          email: string
          id: string
          industry: string | null
          mission_code: string | null
          phone: string
          source_page: string | null
          utm_params: Json | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          budget?: string | null
          company: string
          contact_person: string
          create_types?: string[]
          created_at?: string
          email: string
          id?: string
          industry?: string | null
          mission_code?: string | null
          phone: string
          source_page?: string | null
          utm_params?: Json | null
          website?: string | null
        }
        Update: {
          budget?: string | null
          company?: string
          contact_person?: string
          create_types?: string[]
          created_at?: string
          email?: string
          id?: string
          industry?: string | null
          mission_code?: string | null
          phone?: string
          source_page?: string | null
          utm_params?: Json | null
          website?: string | null
        }
        Relationships: []
      }
      contests: {
        Row: {
          banner_path: string | null
          brief: string
          created_at: string
          deadline: string
          id: string
          is_published: boolean
          prizes: string
          registration_fee_usd: number
          rules: string
          title: string
          video_length: string
        }
        ComputedFields: never
        Insert: {
          banner_path?: string | null
          brief: string
          created_at?: string
          deadline: string
          id?: string
          is_published?: boolean
          prizes: string
          registration_fee_usd?: number
          rules: string
          title: string
          video_length: string
        }
        Update: {
          banner_path?: string | null
          brief?: string
          created_at?: string
          deadline?: string
          id?: string
          is_published?: boolean
          prizes?: string
          registration_fee_usd?: number
          rules?: string
          title?: string
          video_length?: string
        }
        Relationships: []
      }
      creator_registrations: {
        Row: {
          avatar_slug: string
          avatar_url: string | null
          created_at: string
          creator_number: number | null
          email: string
          experience: string | null
          full_name: string
          id: string
          is_visible: boolean
          location: string | null
          mission_code: string | null
          phone: string
          portfolio_url: string | null
          public_id: string | null
          source_page: string | null
          speciality: string | null
          tools: string[]
          utm_params: Json | null
        }
        ComputedFields: never
        Insert: {
          avatar_slug?: string
          avatar_url?: string | null
          created_at?: string
          creator_number?: number | null
          email: string
          experience?: string | null
          full_name: string
          id?: string
          is_visible?: boolean
          location?: string | null
          mission_code?: string | null
          phone: string
          portfolio_url?: string | null
          public_id?: string | null
          source_page?: string | null
          speciality?: string | null
          tools?: string[]
          utm_params?: Json | null
        }
        Update: {
          avatar_slug?: string
          avatar_url?: string | null
          created_at?: string
          creator_number?: number | null
          email?: string
          experience?: string | null
          full_name?: string
          id?: string
          is_visible?: boolean
          location?: string | null
          mission_code?: string | null
          phone?: string
          portfolio_url?: string | null
          public_id?: string | null
          source_page?: string | null
          speciality?: string | null
          tools?: string[]
          utm_params?: Json | null
        }
        Relationships: []
      }
      hire_requests: {
        Row: {
          brand_name: string
          budget: string
          business_email: string
          contact_person: string
          created_at: string
          creator_public_id: string
          id: string
          phone: string
          project_details: string
          status: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          brand_name: string
          budget: string
          business_email: string
          contact_person: string
          created_at?: string
          creator_public_id: string
          id?: string
          phone: string
          project_details: string
          status?: string
          website?: string | null
        }
        Update: {
          brand_name?: string
          budget?: string
          business_email?: string
          contact_person?: string
          created_at?: string
          creator_public_id?: string
          id?: string
          phone?: string
          project_details?: string
          status?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hire_requests_creator_public_id_fkey"
            columns: ["creator_public_id"]
            isOneToOne: false
            referencedRelation: "public_creators"
            referencedColumns: ["public_id"]
          },
        ]
      }
      member_profiles: {
        Row: {
          account_type: string
          contact_email: string
          created_at: string
          display_name: string
          photo_path: string | null
          role_title: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_type: string
          contact_email: string
          created_at?: string
          display_name: string
          photo_path?: string | null
          role_title?: string | null
          user_id?: string
        }
        Update: {
          account_type?: string
          contact_email?: string
          created_at?: string
          display_name?: string
          photo_path?: string | null
          role_title?: string | null
          user_id?: string
        }
        Relationships: []
      }
      project_proposals: {
        Row: {
          created_at: string
          creator_id: string
          id: string
          message: string
          portfolio_link: string | null
          project_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id?: string
          id?: string
          message: string
          portfolio_link?: string | null
          project_id: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          id?: string
          message?: string
          portfolio_link?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_proposals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          admin_hidden: boolean
          budget: string
          category: string
          created_at: string
          deadline: string
          description: string
          duration_format: string
          id: string
          is_published: boolean
          owner_id: string
          poster_name: string
          poster_photo_path: string | null
          poster_role: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          admin_hidden?: boolean
          budget: string
          category: string
          created_at?: string
          deadline: string
          description: string
          duration_format: string
          id?: string
          is_published?: boolean
          owner_id?: string
          poster_name?: string
          poster_photo_path?: string | null
          poster_role?: string | null
          title: string
        }
        Update: {
          admin_hidden?: boolean
          budget?: string
          category?: string
          created_at?: string
          deadline?: string
          description?: string
          duration_format?: string
          id?: string
          is_published?: boolean
          owner_id?: string
          poster_name?: string
          poster_photo_path?: string | null
          poster_role?: string | null
          title?: string
        }
        Relationships: []
      }
      public_creators: {
        Row: {
          ai_tools: string[]
          avatar_category: string
          avatar_name: string
          avatar_slug: string
          avatar_url: string | null
          city_country: string | null
          created_at: string
          creator_number: number
          experience_level: string | null
          full_name: string
          is_visible: boolean
          portfolio_link: string | null
          primary_speciality: string | null
          public_id: string
        }
        ComputedFields: never
        Insert: {
          ai_tools?: string[]
          avatar_category?: string
          avatar_name?: string
          avatar_slug?: string
          avatar_url?: string | null
          city_country?: string | null
          created_at?: string
          creator_number: number
          experience_level?: string | null
          full_name: string
          is_visible?: boolean
          portfolio_link?: string | null
          primary_speciality?: string | null
          public_id: string
        }
        Update: {
          ai_tools?: string[]
          avatar_category?: string
          avatar_name?: string
          avatar_slug?: string
          avatar_url?: string | null
          city_country?: string | null
          created_at?: string
          creator_number?: number
          experience_level?: string | null
          full_name?: string
          is_visible?: boolean
          portfolio_link?: string | null
          primary_speciality?: string | null
          public_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: string
          user_id: string
        }
        Update: {
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      avatar_identity: { Args: { slug: string }; Returns: Json }
      creator_launch_id: { Args: { launch_code: string }; Returns: string }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_jv_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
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
