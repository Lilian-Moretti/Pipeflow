export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string;
          slug: string;
          name: string;
          plan: Database["public"]["Enums"]["workspace_plan"];
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          plan?: Database["public"]["Enums"]["workspace_plan"];
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          plan?: Database["public"]["Enums"]["workspace_plan"];
          created_by?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      workspace_members: {
        Row: {
          workspace_id: string;
          user_id: string;
          role: Database["public"]["Enums"]["user_role"];
          created_at: string;
        };
        Insert: {
          workspace_id: string;
          user_id: string;
          role?: Database["public"]["Enums"]["user_role"];
          created_at?: string;
        };
        Update: {
          workspace_id?: string;
          user_id?: string;
          role?: Database["public"]["Enums"]["user_role"];
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      leads: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          email: string;
          phone: string | null;
          company: string | null;
          job_title: string | null;
          status: Database["public"]["Enums"]["lead_status"];
          owner_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          email: string;
          phone?: string | null;
          company?: string | null;
          job_title?: string | null;
          status?: Database["public"]["Enums"]["lead_status"];
          owner_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          company?: string | null;
          job_title?: string | null;
          status?: Database["public"]["Enums"]["lead_status"];
          owner_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "leads_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      deals: {
        Row: {
          id: string;
          workspace_id: string;
          title: string;
          value: number;
          lead_id: string | null;
          owner_id: string | null;
          due_date: string | null;
          stage: Database["public"]["Enums"]["deal_stage"];
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          title: string;
          value?: number;
          lead_id?: string | null;
          owner_id?: string | null;
          due_date?: string | null;
          stage?: Database["public"]["Enums"]["deal_stage"];
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          title?: string;
          value?: number;
          lead_id?: string | null;
          owner_id?: string | null;
          due_date?: string | null;
          stage?: Database["public"]["Enums"]["deal_stage"];
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "deals_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deals_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: false;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
        ];
      };
      activities: {
        Row: {
          id: string;
          workspace_id: string;
          lead_id: string;
          type: Database["public"]["Enums"]["activity_type"];
          description: string;
          author_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          lead_id: string;
          type: Database["public"]["Enums"]["activity_type"];
          description: string;
          author_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          lead_id?: string;
          type?: Database["public"]["Enums"]["activity_type"];
          description?: string;
          author_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activities_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activities_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: false;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
        ];
      };
      workspace_invites: {
        Row: {
          id: string;
          workspace_id: string;
          email: string;
          role: Database["public"]["Enums"]["user_role"];
          token: string;
          status: Database["public"]["Enums"]["invite_status"];
          invited_by: string;
          created_at: string;
          expires_at: string;
          accepted_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          email: string;
          role?: Database["public"]["Enums"]["user_role"];
          token?: string;
          status?: Database["public"]["Enums"]["invite_status"];
          invited_by: string;
          created_at?: string;
          expires_at?: string;
          accepted_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          email?: string;
          role?: Database["public"]["Enums"]["user_role"];
          token?: string;
          status?: Database["public"]["Enums"]["invite_status"];
          invited_by?: string;
          created_at?: string;
          expires_at?: string;
          accepted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "workspace_invites_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          id: string;
          workspace_id: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          status: Database["public"]["Enums"]["subscription_status"] | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          status?: Database["public"]["Enums"]["subscription_status"] | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          status?: Database["public"]["Enums"]["subscription_status"] | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: true;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      workspace_plan: "free" | "pro";
      user_role: "admin" | "membro";
      lead_status: "novo" | "contatado" | "qualificado" | "convertido" | "perdido";
      deal_stage:
        | "novo_lead"
        | "contato_realizado"
        | "proposta_enviada"
        | "negociacao"
        | "fechado_ganho"
        | "fechado_perdido";
      activity_type: "ligacao" | "email" | "reuniao" | "nota";
      invite_status: "pending" | "accepted" | "revoked";
      subscription_status:
        | "trialing"
        | "active"
        | "past_due"
        | "canceled"
        | "incomplete"
        | "incomplete_expired"
        | "unpaid";
    };
    CompositeTypes: Record<string, never>;
  };
}
