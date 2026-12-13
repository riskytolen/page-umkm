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
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_name: string
          created_at: string
          id: number
          new_data: Json | null
          previous_data: Json | null
          target_id: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_name: string
          created_at?: string
          id?: never
          new_data?: Json | null
          previous_data?: Json | null
          target_id?: string | null
          target_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_name?: string
          created_at?: string
          id?: never
          new_data?: Json | null
          previous_data?: Json | null
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          area: string
          category: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          phone: string
          pickup_address: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area: string
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          phone: string
          pickup_address: string
          updated_at?: string
        }
        Update: {
          area?: string
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          phone?: string
          pickup_address?: string
          updated_at?: string
        }
        Relationships: []
      }
      drivers: {
        Row: {
          area: string
          archived_at: string | null
          auth_user_id: string | null
          completed_today: number
          created_at: string
          fit: Database["public"]["Enums"]["fit_status"]
          id: string
          is_active: boolean
          name: string
          phone: string
          rating: number
          status: Database["public"]["Enums"]["driver_status"]
          updated_at: string
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          area: string
          archived_at?: string | null
          auth_user_id?: string | null
          completed_today?: number
          created_at?: string
          fit?: Database["public"]["Enums"]["fit_status"]
          id?: string
          is_active?: boolean
          name: string
          phone: string
          rating?: number
          status?: Database["public"]["Enums"]["driver_status"]
          updated_at?: string
          vehicle_id?: string | null
        }
        Update: {
          area?: string
          archived_at?: string | null
          auth_user_id?: string | null
          completed_today?: number
          created_at?: string
          fit?: Database["public"]["Enums"]["fit_status"]
          id?: string
          is_active?: boolean
          name?: string
          phone?: string
          rating?: number
          status?: Database["public"]["Enums"]["driver_status"]
          updated_at?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drivers_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor_id: string | null
          actor_name: string
          created_at: string
          detail: string | null
          event_type: string
          id: number
          label: string
          order_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string
          created_at?: string
          detail?: string | null
          event_type: string
          id?: never
          label: string
          order_id: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string
          created_at?: string
          detail?: string | null
          event_type?: string
          id?: never
          label?: string
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          actual_weight_kg: number | null
          cancelled_at: string | null
          code: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          customer_name: string
          distance_km: number
          driver_id: string | null
          fare: number
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          pickup_address: string
          pickup_window: string
          recipient_address: string
          recipient_name: string
          recipient_zone: string
          service: Database["public"]["Enums"]["service_type"]
          status: Database["public"]["Enums"]["order_status"]
          updated_at: string
          vehicle_id: string | null
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          actual_weight_kg?: number | null
          cancelled_at?: string | null
          code?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_id: string
          customer_name: string
          distance_km: number
          driver_id?: string | null
          fare: number
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          pickup_address: string
          pickup_window: string
          recipient_address: string
          recipient_name: string
          recipient_zone: string
          service: Database["public"]["Enums"]["service_type"]
          status?: Database["public"]["Enums"]["order_status"]
          updated_at?: string
          vehicle_id?: string | null
          weight_kg: number
        }
        Update: {
          actual_weight_kg?: number | null
          cancelled_at?: string | null
          code?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string
          customer_name?: string
          distance_km?: number
          driver_id?: string | null
          fare?: number
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          pickup_address?: string
          pickup_window?: string
          recipient_address?: string
          recipient_name?: string
          recipient_zone?: string
          service?: Database["public"]["Enums"]["service_type"]
          status?: Database["public"]["Enums"]["order_status"]
          updated_at?: string
          vehicle_id?: string | null
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          paid_at: string | null
          reference: string
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          paid_at?: string | null
          reference: string
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          order_id?: string
          paid_at?: string | null
          reference?: string
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          disabled_at: string | null
          email: string
          full_name: string
          id: string
          is_active: boolean
          last_seen_at: string | null
          must_change_password: boolean
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          disabled_at?: string | null
          email: string
          full_name: string
          id: string
          is_active?: boolean
          last_seen_at?: string | null
          must_change_password?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          disabled_at?: string | null
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
          last_seen_at?: string | null
          must_change_password?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          capacity_kg: number
          cold_chain: boolean
          created_at: string
          id: string
          is_active: boolean
          next_service: string | null
          note: string | null
          odometer_km: number
          p2h: Database["public"]["Enums"]["p2h_status"]
          plate: string
          type: Database["public"]["Enums"]["vehicle_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capacity_kg: number
          cold_chain?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          next_service?: string | null
          note?: string | null
          odometer_km?: number
          p2h?: Database["public"]["Enums"]["p2h_status"]
          plate: string
          type: Database["public"]["Enums"]["vehicle_type"]
          updated_at?: string
        }
        Update: {
          capacity_kg?: number
          cold_chain?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          next_service?: string | null
          note?: string | null
          odometer_km?: number
          p2h?: Database["public"]["Enums"]["p2h_status"]
          plate?: string
          type?: Database["public"]["Enums"]["vehicle_type"]
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_driver: {
        Args: { p_driver_id: string; p_order_code: string }
        Returns: {
          actual_weight_kg: number | null
          cancelled_at: string | null
          code: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          customer_name: string
          distance_km: number
          driver_id: string | null
          fare: number
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          pickup_address: string
          pickup_window: string
          recipient_address: string
          recipient_name: string
          recipient_zone: string
          service: Database["public"]["Enums"]["service_type"]
          status: Database["public"]["Enums"]["order_status"]
          updated_at: string
          vehicle_id: string | null
          weight_kg: number
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_order: {
        Args: {
          p_customer_id: string
          p_distance_km: number
          p_method: Database["public"]["Enums"]["payment_method"]
          p_notes?: string
          p_pickup_window: string
          p_recipient_address: string
          p_recipient_name: string
          p_recipient_zone: string
          p_service: Database["public"]["Enums"]["service_type"]
          p_weight_kg: number
        }
        Returns: {
          actual_weight_kg: number | null
          cancelled_at: string | null
          code: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          customer_name: string
          distance_km: number
          driver_id: string | null
          fare: number
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          pickup_address: string
          pickup_window: string
          recipient_address: string
          recipient_name: string
          recipient_zone: string
          service: Database["public"]["Enums"]["service_type"]
          status: Database["public"]["Enums"]["order_status"]
          updated_at: string
          vehicle_id: string | null
          weight_kg: number
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      driver_order_action: {
        Args: { p_action: string; p_note?: string; p_order_code: string }
        Returns: {
          actual_weight_kg: number | null
          cancelled_at: string | null
          code: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          customer_name: string
          distance_km: number
          driver_id: string | null
          fare: number
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          pickup_address: string
          pickup_window: string
          recipient_address: string
          recipient_name: string
          recipient_zone: string
          service: Database["public"]["Enums"]["service_type"]
          status: Database["public"]["Enums"]["order_status"]
          updated_at: string
          vehicle_id: string | null
          weight_kg: number
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      driver_touch_last_seen: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      driver_mark_password_changed: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      settle_cash: {
        Args: { p_order_code: string }
        Returns: {
          amount: number
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          paid_at: string | null
          reference: string
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      transition_order: {
        Args: {
          p_note?: string
          p_order_code: string
          p_status: Database["public"]["Enums"]["order_status"]
        }
        Returns: {
          actual_weight_kg: number | null
          cancelled_at: string | null
          code: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          customer_name: string
          distance_km: number
          driver_id: string | null
          fare: number
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          pickup_address: string
          pickup_window: string
          recipient_address: string
          recipient_name: string
          recipient_zone: string
          service: Database["public"]["Enums"]["service_type"]
          status: Database["public"]["Enums"]["order_status"]
          updated_at: string
          vehicle_id: string | null
          weight_kg: number
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      verify_payment: {
        Args: { p_order_code: string }
        Returns: {
          amount: number
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          paid_at: string | null
          reference: string
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "super_admin" | "operator" | "finance" | "driver"
      driver_status: "Aktif" | "Istirahat" | "Off"
      fit_status: "Lulus" | "Menunggu" | "Tidak lulus" | "Belum"
      order_status:
        | "Menunggu"
        | "Divalidasi"
        | "Pickup"
        | "Pengantaran"
        | "Selesai"
        | "Bermasalah"
        | "Dibatalkan"
      p2h_status: "Lulus" | "Perlu perbaikan" | "Belum"
      payment_method: "Transfer" | "QRIS" | "COD"
      payment_status:
        | "Belum bayar"
        | "Menunggu verifikasi"
        | "Lunas"
        | "Belum disetor"
      service_type: "Frozen" | "Chilled"
      vehicle_type: "Motor" | "Van" | "Pickup"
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
    Enums: {
      app_role: ["super_admin", "operator", "finance", "driver"],
      driver_status: ["Aktif", "Istirahat", "Off"],
      fit_status: ["Lulus", "Menunggu", "Tidak lulus", "Belum"],
      order_status: [
        "Menunggu",
        "Divalidasi",
        "Pickup",
        "Pengantaran",
        "Selesai",
        "Bermasalah",
        "Dibatalkan",
      ],
      p2h_status: ["Lulus", "Perlu perbaikan", "Belum"],
      payment_method: ["Transfer", "QRIS", "COD"],
      payment_status: [
        "Belum bayar",
        "Menunggu verifikasi",
        "Lunas",
        "Belum disetor",
      ],
      service_type: ["Frozen", "Chilled"],
      vehicle_type: ["Motor", "Van", "Pickup"],
    },
  },
} as const

