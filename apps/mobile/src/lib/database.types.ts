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
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      care_logs: {
        Row: {
          created_at: string
          details: Json | null
          household_id: string
          id: string
          kind: string
          logged_at: string
          logged_by: string
          note: string | null
          occurrence_date: string
          pet_id: string
          photo_path: string | null
          routine_id: string | null
          scheduled_time: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          household_id: string
          id?: string
          kind: string
          logged_at?: string
          logged_by: string
          note?: string | null
          occurrence_date: string
          pet_id: string
          photo_path?: string | null
          routine_id?: string | null
          scheduled_time?: string | null
          status: string
        }
        Update: {
          created_at?: string
          details?: Json | null
          household_id?: string
          id?: string
          kind?: string
          logged_at?: string
          logged_by?: string
          note?: string | null
          occurrence_date?: string
          pet_id?: string
          photo_path?: string | null
          routine_id?: string | null
          scheduled_time?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_logs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_logs_logged_by_fkey"
            columns: ["logged_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_logs_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_logs_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "care_routines"
            referencedColumns: ["id"]
          },
        ]
      }
      care_routines: {
        Row: {
          created_at: string
          created_by: string
          days_of_week: number[] | null
          details: Json | null
          household_id: string
          id: string
          is_active: boolean
          kind: string
          pet_id: string
          times: string[]
          title: string
          updated_at: string
          usual_assignee: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          days_of_week?: number[] | null
          details?: Json | null
          household_id: string
          id?: string
          is_active?: boolean
          kind: string
          pet_id: string
          times?: string[]
          title: string
          updated_at?: string
          usual_assignee?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          days_of_week?: number[] | null
          details?: Json | null
          household_id?: string
          id?: string
          is_active?: boolean
          kind?: string
          pet_id?: string
          times?: string[]
          title?: string
          updated_at?: string
          usual_assignee?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "care_routines_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_routines_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_routines_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_routines_usual_assignee_fkey"
            columns: ["usual_assignee"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          household_id: string
          joined_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          household_id: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          household_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          created_at: string
          created_by: string
          currency_code: string
          id: string
          name: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          currency_code?: string
          id?: string
          name: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          currency_code?: string
          id?: string
          name?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "households_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_contacts: {
        Row: {
          address: string | null
          created_at: string
          created_by: string
          household_id: string
          id: string
          kind: string
          name: string
          notes: string | null
          pet_id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          created_by: string
          household_id: string
          id?: string
          kind: string
          name: string
          notes?: string | null
          pet_id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string
          household_id?: string
          id?: string
          kind?: string
          name?: string
          notes?: string | null
          pet_id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_contacts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_contacts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_contacts_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_weight_logs: {
        Row: {
          created_at: string
          created_by: string
          household_id: string
          id: string
          measured_on: string
          pet_id: string
          weight_grams: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          household_id: string
          id?: string
          measured_on: string
          pet_id: string
          weight_grams: number
        }
        Update: {
          created_at?: string
          created_by?: string
          household_id?: string
          id?: string
          measured_on?: string
          pet_id?: string
          weight_grams?: number
        }
        Relationships: [
          {
            foreignKeyName: "pet_weight_logs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_weight_logs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_weight_logs_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          adoption_date: string | null
          allergies: string[]
          birthday_is_approximate: boolean
          breed: string | null
          color: string | null
          conditions: string | null
          created_at: string
          created_by: string
          date_of_birth: string | null
          diet_notes: string | null
          household_id: string
          id: string
          microchip_number: string | null
          name: string
          neutered: boolean | null
          photo_path: string | null
          sex: string | null
          species: string
          status: string
          updated_at: string
          weight_grams: number | null
        }
        ComputedFields: never
        Insert: {
          adoption_date?: string | null
          allergies?: string[]
          birthday_is_approximate?: boolean
          breed?: string | null
          color?: string | null
          conditions?: string | null
          created_at?: string
          created_by: string
          date_of_birth?: string | null
          diet_notes?: string | null
          household_id: string
          id?: string
          microchip_number?: string | null
          name: string
          neutered?: boolean | null
          photo_path?: string | null
          sex?: string | null
          species: string
          status?: string
          updated_at?: string
          weight_grams?: number | null
        }
        Update: {
          adoption_date?: string | null
          allergies?: string[]
          birthday_is_approximate?: boolean
          breed?: string | null
          color?: string | null
          conditions?: string | null
          created_at?: string
          created_by?: string
          date_of_birth?: string | null
          diet_notes?: string | null
          household_id?: string
          id?: string
          microchip_number?: string | null
          name?: string
          neutered?: boolean | null
          photo_path?: string | null
          sex?: string | null
          species?: string
          status?: string
          updated_at?: string
          weight_grams?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          full_name: string
          id: string
          locale: string
          timezone: string
          updated_at: string
          weight_unit: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          full_name: string
          id: string
          locale?: string
          timezone?: string
          updated_at?: string
          weight_unit?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string
          id?: string
          locale?: string
          timezone?: string
          updated_at?: string
          weight_unit?: string
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          device_id: string
          id: string
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          device_id: string
          id?: string
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          device_id?: string
          id?: string
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          household_id: string
          id: string
          payer_user_id: string | null
          plan: string
          status: string
          store: string | null
          store_ref: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_period_end?: string | null
          household_id: string
          id?: string
          payer_user_id?: string | null
          plan?: string
          status?: string
          store?: string | null
          store_ref?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          household_id?: string
          id?: string
          payer_user_id?: string | null
          plan?: string
          status?: string
          store?: string | null
          store_ref?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: true
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_payer_user_id_fkey"
            columns: ["payer_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_household: {
        Args: { p_currency_code?: string; p_name: string; p_timezone?: string }
        Returns: {
          created_at: string
          created_by: string
          currency_code: string
          id: string
          name: string
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "households"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ensure_household: {
        Args: { p_name?: string }
        Returns: {
          created_at: string
          created_by: string
          currency_code: string
          id: string
          name: string
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "households"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_household_role: {
        Args: { p_household_id: string; p_roles: string[] }
        Returns: boolean
      }
      is_household_member: {
        Args: { p_household_id: string }
        Returns: boolean
      }
      log_care_task: {
        Args: {
          p_details?: Json
          p_household_id: string
          p_kind: string
          p_note?: string
          p_occurrence_date: string
          p_pet_id: string
          p_routine_id: string
          p_scheduled_time: string
          p_status?: string
        }
        Returns: {
          created_at: string
          details: Json | null
          household_id: string
          id: string
          kind: string
          logged_at: string
          logged_by: string
          note: string | null
          occurrence_date: string
          pet_id: string
          photo_path: string | null
          routine_id: string | null
          scheduled_time: string | null
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "care_logs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      shares_household_with: {
        Args: { p_other_user_id: string }
        Returns: boolean
      }
      today_tasks: {
        Args: { p_date: string; p_household_id: string }
        Returns: Database["public"]["CompositeTypes"]["today_task"][]
        SetofOptions: {
          from: "*"
          to: "today_task"
          isOneToOne: false
          isSetofReturn: true
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      today_task: {
        routine_id: string | null
        pet_id: string | null
        pet_name: string | null
        pet_photo_path: string | null
        title: string | null
        kind: string | null
        scheduled_time: string | null
        status: string | null
        logged_by_id: string | null
        logged_by_name: string | null
        logged_at: string | null
        log_id: string | null
        routine_created_at: string | null
      }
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
