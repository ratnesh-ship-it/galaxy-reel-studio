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
      contest_entries: {
        Row: {
          contest_id: string
          created_at: string
          creator_id: string
          id: string
          payment_status: string
        }
        ComputedFields: never
        Insert: {
          contest_id: string
          created_at?: string
          creator_id?: string
          id?: string
          payment_status?: string
        }
        Update: {
          contest_id?: string
          created_at?: string
          creator_id?: string
          id?: string
          payment_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "contest_entries_contest_id_fkey"
            columns: ["contest_id"]
            isOneToOne: false
            referencedRelation: "contests"
            referencedColumns: ["id"]
          },
        ]
      }
      contests: {
        Row: {
          admin_hidden: boolean
          banner_path: string | null
          brief: string
          city: string | null
          created_at: string
          deadline: string
          id: string
          is_published: boolean
          kind: string
          owner_id: string | null
          prizes: string
          registration_fee_usd: number
          rules: string
          starts_at: string | null
          title: string
          venue: string | null
          video_length: string
        }
        ComputedFields: never
        Insert: {
          admin_hidden?: boolean
          banner_path?: string | null
          brief: string
          city?: string | null
          created_at?: string
          deadline: string
          id?: string
          is_published?: boolean
          kind?: string
          owner_id?: string | null
          prizes: string
          registration_fee_usd?: number
          rules: string
          starts_at?: string | null
          title: string
          venue?: string | null
          video_length: string
        }
        Update: {
          admin_hidden?: boolean
          banner_path?: string | null
          brief?: string
          city?: string | null
          created_at?: string
          deadline?: string
          id?: string
          is_published?: boolean
          kind?: string
          owner_id?: string | null
          prizes?: string
          registration_fee_usd?: number
          rules?: string
          starts_at?: string | null
          title?: string
          venue?: string | null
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
          skills: string[]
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
          skills?: string[]
          user_id?: string
        }
        Update: {
          account_type?: string
          contact_email?: string
          created_at?: string
          display_name?: string
          photo_path?: string | null
          role_title?: string | null
          skills?: string[]
          user_id?: string
        }
        Relationships: []
      }
      portfolio_items: {
        Row: {
          category: string
          created_at: string
          creator_id: string
          id: string
          link: string | null
          media_path: string | null
          tags: string[]
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          creator_id?: string
          id?: string
          link?: string | null
          media_path?: string | null
          tags?: string[]
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          creator_id?: string
          id?: string
          link?: string | null
          media_path?: string | null
          tags?: string[]
          title?: string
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
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id?: string
          id?: string
          message: string
          portfolio_link?: string | null
          project_id: string
          status?: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          id?: string
          message?: string
          portfolio_link?: string | null
          project_id?: string
          status?: string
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
          reference_files: string[]
          reference_links: string | null
          status: string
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
          reference_files?: string[]
          reference_links?: string | null
          status?: string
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
          reference_files?: string[]
          reference_links?: string | null
          status?: string
          title?: string
        }
        Relationships: []
      }
      proposal_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          proposal_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          proposal_id: string
          sender_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          proposal_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposal_messages_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "project_proposals"
            referencedColumns: ["id"]
          },
        ]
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
      brand_can_view_creator: { Args: { creator: string }; Returns: boolean }
      brand_proposals: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          creator_code: string
          creator_skills: string[]
          id: string
          message: string
          portfolio: Json
          portfolio_link: string
          project_id: string
          project_title: string
          status: string
        }[]
      }
      creator_code: { Args: { uid: string }; Returns: string }
      creator_launch_id: { Args: { launch_code: string }; Returns: string }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_jv_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_conversation_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      set_proposal_status: {
        Args: { p_id: string; p_status: string }
        Returns: undefined
      }
      visible_contest_banner: { Args: { path: string }; Returns: boolean }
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
