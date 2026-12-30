/**
 * Hand-written Supabase database types for the public tables, the contact
 * inbox and the click-tracking RPC. Keeping this file lets the app type-check
 * without a generated schema and stays in sync with supabase/schema.sql.
 */

export interface Database {
  public: {
    Tables: {
      channels: {
        Row: {
          id: string;
          slug: string;
          platform: "insta" | "youtube";
          name: string;
          handle: string;
          profile_url: string;
          avatar_url: string | null;
          bio: string;
          badge: string;
          accent_color: string;
          step1_label: string;
          step2_label: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          platform: "insta" | "youtube";
          name: string;
          handle: string;
          profile_url: string;
          avatar_url?: string | null;
          bio?: string;
          badge?: string;
          accent_color?: string;
          step1_label?: string;
          step2_label?: string;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["channels"]["Insert"]>;
        Relationships: [];
      };
      videos: {
        Row: {
          id: string;
          channel_id: string;
          slug: string;
          title: string;
          video_url: string;
          embed_type: "youtube" | "instagram" | "none";
          thumbnail_url: string | null;
          excerpt: string;
          blog_content: string;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          channel_id: string;
          slug: string;
          title: string;
          video_url: string;
          embed_type: "youtube" | "instagram" | "none";
          thumbnail_url?: string | null;
          excerpt?: string;
          blog_content?: string;
          is_published?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["videos"]["Insert"]>;
        Relationships: [];
      };
      resources: {
        Row: {
          id: string;
          video_id: string;
          type: "link" | "pdf" | "image" | "prompt" | "skill";
          label: string;
          url: string | null;
          content: string | null;
          file_name: string | null;
          click_count: number;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          video_id: string;
          type: "link" | "pdf" | "image" | "prompt" | "skill";
          label: string;
          url?: string | null;
          content?: string | null;
          file_name?: string | null;
          click_count?: number;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["resources"]["Insert"]>;
        Relationships: [];
      };
      admin_users: {
        Row: {
          email: string;
          created_at: string;
        };
        Insert: {
          email: string;
          created_at?: string;
        };
        Update: Partial<{ email: string; created_at: string }>;
        Relationships: [];
      };
      contact_messages: {
        Row: {
          id: string;
          name: string;
          email: string;
          subject: string;
          message: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          subject: string;
          message: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["contact_messages"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      increment_resource_click: {
        Args: { resource_id: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
