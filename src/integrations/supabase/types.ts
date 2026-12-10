export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      activity_events: {
        Row: {
          actor_id: string | null;
          company_id: string;
          created_at: string;
          id: string;
          run_id: string | null;
          summary: string;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          company_id: string;
          created_at?: string;
          id?: string;
          run_id?: string | null;
          summary: string;
          type: string;
        };
        Update: {
          actor_id?: string | null;
          company_id?: string;
          created_at?: string;
          id?: string;
          run_id?: string | null;
          summary?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_events_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_events_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      ad_accounts: {
        Row: {
          clicks: number;
          company_id: string;
          daily_budget: number;
          hard_cap: number;
          monthly_cap: number;
          paused_reason: string | null;
          signups: number;
          spend: number;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          clicks?: number;
          company_id: string;
          daily_budget?: number;
          hard_cap?: number;
          monthly_cap?: number;
          paused_reason?: string | null;
          signups?: number;
          spend?: number;
          status?: string;
        };
        Update: {
          clicks?: number;
          company_id?: string;
          daily_budget?: number;
          hard_cap?: number;
          monthly_cap?: number;
          paused_reason?: string | null;
          signups?: number;
          spend?: number;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ad_accounts_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      ad_campaigns: {
        Row: {
          approval_id: string | null;
          campaign_asset_id: string | null;
          clicks: number;
          company_id: string;
          created_at: string;
          created_by: string | null;
          creative: string;
          daily_budget: number;
          external_id: string | null;
          id: string;
          impressions: number;
          link_id: string | null;
          name: string;
          paused_reason: string | null;
          platform: string;
          spend: number;
          status: string;
          synced_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          approval_id?: string | null;
          campaign_asset_id?: string | null;
          clicks?: number;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          creative: string;
          daily_budget: number;
          external_id?: string | null;
          id?: string;
          impressions?: number;
          link_id?: string | null;
          name: string;
          paused_reason?: string | null;
          platform: string;
          spend?: number;
          status?: string;
          synced_at?: string | null;
        };
        Update: {
          approval_id?: string | null;
          campaign_asset_id?: string | null;
          clicks?: number;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          creative?: string;
          daily_budget?: number;
          external_id?: string | null;
          id?: string;
          impressions?: number;
          link_id?: string | null;
          name?: string;
          paused_reason?: string | null;
          platform?: string;
          spend?: number;
          status?: string;
          synced_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ad_campaigns_approval_id_fkey";
            columns: ["approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ad_campaigns_campaign_asset_id_fkey";
            columns: ["campaign_asset_id"];
            isOneToOne: false;
            referencedRelation: "campaign_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ad_campaigns_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ad_campaigns_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ad_campaigns_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "link_stats";
            referencedColumns: ["link_id"];
          },
          {
            foreignKeyName: "ad_campaigns_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "tracked_links";
            referencedColumns: ["id"];
          },
        ];
      };
      ad_spend_daily: {
        Row: {
          ad_campaign_id: string;
          clicks: number;
          company_id: string;
          day: string;
          impressions: number;
          spend_gbp: number;
        };
        ComputedFields: never;
        Insert: {
          ad_campaign_id: string;
          clicks?: number;
          company_id: string;
          day: string;
          impressions?: number;
          spend_gbp?: number;
        };
        Update: {
          ad_campaign_id?: string;
          clicks?: number;
          company_id?: string;
          day?: string;
          impressions?: number;
          spend_gbp?: number;
        };
        Relationships: [
          {
            foreignKeyName: "ad_spend_daily_ad_campaign_id_fkey";
            columns: ["ad_campaign_id"];
            isOneToOne: false;
            referencedRelation: "ad_campaigns";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ad_spend_daily_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      agent_autonomy: {
        Row: {
          action_type: string;
          agent_id: string;
          company_id: string;
          held_at: string | null;
          held_by: string | null;
          hold_reason: string | null;
          level: number;
          mentor_hold_level: number | null;
          release_requested_at: string | null;
          simulating_until: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          action_type: string;
          agent_id: string;
          company_id: string;
          held_at?: string | null;
          held_by?: string | null;
          hold_reason?: string | null;
          level: number;
          mentor_hold_level?: number | null;
          release_requested_at?: string | null;
          simulating_until?: string | null;
          updated_at?: string;
        };
        Update: {
          action_type?: string;
          agent_id?: string;
          company_id?: string;
          held_at?: string | null;
          held_by?: string | null;
          hold_reason?: string | null;
          level?: number;
          mentor_hold_level?: number | null;
          release_requested_at?: string | null;
          simulating_until?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "agent_autonomy_action_type_fkey";
            columns: ["action_type"];
            isOneToOne: false;
            referencedRelation: "autonomy_action_types";
            referencedColumns: ["key"];
          },
          {
            foreignKeyName: "agent_autonomy_agent_id_company_id_fkey";
            columns: ["agent_id", "company_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id", "company_id"];
          },
          {
            foreignKeyName: "agent_autonomy_held_by_fkey";
            columns: ["held_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      agent_autonomy_events: {
        Row: {
          action_type: string;
          agent_id: string;
          approval_id: string | null;
          company_id: string;
          created_at: string;
          decided_by: string | null;
          evidence: NonNullable<Json>;
          from_level: number | null;
          id: string;
          kind: string;
          proposed_by_agent: string | null;
          reason: string;
          to_level: number | null;
        };
        ComputedFields: never;
        Insert: {
          action_type: string;
          agent_id: string;
          approval_id?: string | null;
          company_id: string;
          created_at?: string;
          decided_by?: string | null;
          evidence?: NonNullable<Json>;
          from_level?: number | null;
          id?: string;
          kind: string;
          proposed_by_agent?: string | null;
          reason: string;
          to_level?: number | null;
        };
        Update: {
          action_type?: string;
          agent_id?: string;
          approval_id?: string | null;
          company_id?: string;
          created_at?: string;
          decided_by?: string | null;
          evidence?: NonNullable<Json>;
          from_level?: number | null;
          id?: string;
          kind?: string;
          proposed_by_agent?: string | null;
          reason?: string;
          to_level?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "agent_autonomy_events_action_type_fkey";
            columns: ["action_type"];
            isOneToOne: false;
            referencedRelation: "autonomy_action_types";
            referencedColumns: ["key"];
          },
          {
            foreignKeyName: "agent_autonomy_events_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_autonomy_events_approval_id_fkey";
            columns: ["approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_autonomy_events_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_autonomy_events_decided_by_fkey";
            columns: ["decided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_autonomy_events_proposed_by_agent_fkey";
            columns: ["proposed_by_agent"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      agent_catalogue: {
        Row: {
          budget_per_month_credits: number | null;
          budget_per_run_credits: number;
          crew_pillar: Database["public"]["Enums"]["crew_pillar"];
          engine: boolean;
          entry_paths: Database["public"]["Enums"]["entry_path"][];
          from_stage: Database["public"]["Enums"]["stage"];
          job_types: string[];
          key: string;
          min_plan: Database["public"]["Enums"]["company_plan"];
          minutes_per_outcome: number;
          model_tier: string;
          name: string;
          needs: Json | null;
          outcome_metric: NonNullable<Json>;
          prompt_version: number;
          role: string;
          skills: string[];
          skills_version: number;
          sort: number;
          start_autonomy: NonNullable<Json>;
          style_ref: string;
          summary: string;
          tools: string[];
          triggers: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          budget_per_month_credits?: number | null;
          budget_per_run_credits: number;
          crew_pillar: Database["public"]["Enums"]["crew_pillar"];
          engine: boolean;
          entry_paths?: Database["public"]["Enums"]["entry_path"][];
          from_stage?: Database["public"]["Enums"]["stage"];
          job_types?: string[];
          key: string;
          min_plan: Database["public"]["Enums"]["company_plan"];
          minutes_per_outcome?: number;
          model_tier: string;
          name: string;
          needs?: Json | null;
          outcome_metric: NonNullable<Json>;
          prompt_version?: number;
          role: string;
          skills?: string[];
          skills_version?: number;
          sort: number;
          start_autonomy?: NonNullable<Json>;
          style_ref: string;
          summary: string;
          tools?: string[];
          triggers?: NonNullable<Json>;
        };
        Update: {
          budget_per_month_credits?: number | null;
          budget_per_run_credits?: number;
          crew_pillar?: Database["public"]["Enums"]["crew_pillar"];
          engine?: boolean;
          entry_paths?: Database["public"]["Enums"]["entry_path"][];
          from_stage?: Database["public"]["Enums"]["stage"];
          job_types?: string[];
          key?: string;
          min_plan?: Database["public"]["Enums"]["company_plan"];
          minutes_per_outcome?: number;
          model_tier?: string;
          name?: string;
          needs?: Json | null;
          outcome_metric?: NonNullable<Json>;
          prompt_version?: number;
          role?: string;
          skills?: string[];
          skills_version?: number;
          sort?: number;
          start_autonomy?: NonNullable<Json>;
          style_ref?: string;
          summary?: string;
          tools?: string[];
          triggers?: NonNullable<Json>;
        };
        Relationships: [];
      };
      agent_jobs: {
        Row: {
          agent_id: string | null;
          attempts: number;
          company_id: string;
          created_at: string;
          created_by: string | null;
          estimated_credits: number;
          finished_at: string | null;
          heartbeat_at: string | null;
          id: string;
          job_type: string;
          last_error: string | null;
          locked_by: string | null;
          max_attempts: number;
          payload: NonNullable<Json>;
          run_id: string | null;
          scheduled_for: string;
          started_at: string | null;
          status: Database["public"]["Enums"]["job_status"];
          task_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          agent_id?: string | null;
          attempts?: number;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          estimated_credits?: number;
          finished_at?: string | null;
          heartbeat_at?: string | null;
          id?: string;
          job_type: string;
          last_error?: string | null;
          locked_by?: string | null;
          max_attempts?: number;
          payload?: NonNullable<Json>;
          run_id?: string | null;
          scheduled_for?: string;
          started_at?: string | null;
          status?: Database["public"]["Enums"]["job_status"];
          task_id?: string | null;
        };
        Update: {
          agent_id?: string | null;
          attempts?: number;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          estimated_credits?: number;
          finished_at?: string | null;
          heartbeat_at?: string | null;
          id?: string;
          job_type?: string;
          last_error?: string | null;
          locked_by?: string | null;
          max_attempts?: number;
          payload?: NonNullable<Json>;
          run_id?: string | null;
          scheduled_for?: string;
          started_at?: string | null;
          status?: Database["public"]["Enums"]["job_status"];
          task_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "agent_jobs_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_jobs_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_jobs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_jobs_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_jobs_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      agent_runs: {
        Row: {
          agent_id: string | null;
          company_id: string;
          cost_usd: number;
          created_at: string;
          credits_charged: number;
          finished_at: string | null;
          id: string;
          job_id: string | null;
          model: string;
          pillar: Database["public"]["Enums"]["pillar"];
          started_at: string | null;
          status: Database["public"]["Enums"]["run_status"];
          steps: NonNullable<Json>;
          task: string;
          task_id: string | null;
          usage: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          agent_id?: string | null;
          company_id: string;
          cost_usd?: number;
          created_at?: string;
          credits_charged?: number;
          finished_at?: string | null;
          id?: string;
          job_id?: string | null;
          model: string;
          pillar: Database["public"]["Enums"]["pillar"];
          started_at?: string | null;
          status?: Database["public"]["Enums"]["run_status"];
          steps?: NonNullable<Json>;
          task: string;
          task_id?: string | null;
          usage?: NonNullable<Json>;
        };
        Update: {
          agent_id?: string | null;
          company_id?: string;
          cost_usd?: number;
          created_at?: string;
          credits_charged?: number;
          finished_at?: string | null;
          id?: string;
          job_id?: string | null;
          model?: string;
          pillar?: Database["public"]["Enums"]["pillar"];
          started_at?: string | null;
          status?: Database["public"]["Enums"]["run_status"];
          steps?: NonNullable<Json>;
          task?: string;
          task_id?: string | null;
          usage?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "agent_runs_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_runs_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_runs_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "agent_jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agent_runs_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      agents: {
        Row: {
          budget_per_month_credits: number | null;
          budget_per_run_credits: number;
          catalogue_key: string | null;
          company_id: string;
          created_at: string;
          crew_pillar: Database["public"]["Enums"]["crew_pillar"];
          handoffs: NonNullable<Json>;
          id: string;
          model_tier: string;
          name: string;
          outcome_metric: NonNullable<Json>;
          prompt_version: number;
          role: string;
          skills: string[];
          skills_version: number;
          status: Database["public"]["Enums"]["agent_status"];
          style_ref: string;
          tools: string[];
          triggers: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          budget_per_month_credits?: number | null;
          budget_per_run_credits: number;
          catalogue_key?: string | null;
          company_id: string;
          created_at?: string;
          crew_pillar: Database["public"]["Enums"]["crew_pillar"];
          handoffs?: NonNullable<Json>;
          id?: string;
          model_tier: string;
          name: string;
          outcome_metric: NonNullable<Json>;
          prompt_version?: number;
          role: string;
          skills?: string[];
          skills_version?: number;
          status?: Database["public"]["Enums"]["agent_status"];
          style_ref: string;
          tools?: string[];
          triggers?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          budget_per_month_credits?: number | null;
          budget_per_run_credits?: number;
          catalogue_key?: string | null;
          company_id?: string;
          created_at?: string;
          crew_pillar?: Database["public"]["Enums"]["crew_pillar"];
          handoffs?: NonNullable<Json>;
          id?: string;
          model_tier?: string;
          name?: string;
          outcome_metric?: NonNullable<Json>;
          prompt_version?: number;
          role?: string;
          skills?: string[];
          skills_version?: number;
          status?: Database["public"]["Enums"]["agent_status"];
          style_ref?: string;
          tools?: string[];
          triggers?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "agents_catalogue_key_fkey";
            columns: ["catalogue_key"];
            isOneToOne: false;
            referencedRelation: "agent_catalogue";
            referencedColumns: ["key"];
          },
          {
            foreignKeyName: "agents_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      anthropic_usage: {
        Row: {
          cost_usd: number;
          day: string;
          imported_at: string;
          input_tokens: number;
          model: string;
          output_tokens: number;
        };
        ComputedFields: never;
        Insert: {
          cost_usd?: number;
          day: string;
          imported_at?: string;
          input_tokens?: number;
          model: string;
          output_tokens?: number;
        };
        Update: {
          cost_usd?: number;
          day?: string;
          imported_at?: string;
          input_tokens?: number;
          model?: string;
          output_tokens?: number;
        };
        Relationships: [];
      };
      approvals: {
        Row: {
          action_type: Database["public"]["Enums"]["approval_action"];
          company_id: string;
          created_at: string;
          decided_at: string | null;
          decided_by: string | null;
          decision_note: string | null;
          estimated_credits: number;
          executed_at: string | null;
          execution_attempts: number;
          execution_error: string | null;
          execution_result: Json | null;
          execution_run_id: string | null;
          execution_status: Database["public"]["Enums"]["execution_status"];
          id: string;
          original_payload: Json | null;
          payload: NonNullable<Json>;
          requested_by: string | null;
          run_id: string | null;
          status: Database["public"]["Enums"]["approval_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          action_type: Database["public"]["Enums"]["approval_action"];
          company_id: string;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          decision_note?: string | null;
          estimated_credits?: number;
          executed_at?: string | null;
          execution_attempts?: number;
          execution_error?: string | null;
          execution_result?: Json | null;
          execution_run_id?: string | null;
          execution_status?: Database["public"]["Enums"]["execution_status"];
          id?: string;
          original_payload?: Json | null;
          payload: NonNullable<Json>;
          requested_by?: string | null;
          run_id?: string | null;
          status?: Database["public"]["Enums"]["approval_status"];
          updated_at?: string;
        };
        Update: {
          action_type?: Database["public"]["Enums"]["approval_action"];
          company_id?: string;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          decision_note?: string | null;
          estimated_credits?: number;
          executed_at?: string | null;
          execution_attempts?: number;
          execution_error?: string | null;
          execution_result?: Json | null;
          execution_run_id?: string | null;
          execution_status?: Database["public"]["Enums"]["execution_status"];
          id?: string;
          original_payload?: Json | null;
          payload?: NonNullable<Json>;
          requested_by?: string | null;
          run_id?: string | null;
          status?: Database["public"]["Enums"]["approval_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "approvals_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "approvals_decided_by_fkey";
            columns: ["decided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "approvals_execution_run_id_fkey";
            columns: ["execution_run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "approvals_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "approvals_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      auto_sessions: {
        Row: {
          cap_credits: number;
          company_id: string;
          ends_at: string;
          finished_at: string | null;
          id: string;
          spent_credits: number;
          started_at: string;
          started_by: string | null;
          status: string;
          steps: number;
          stopped_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          cap_credits: number;
          company_id: string;
          ends_at: string;
          finished_at?: string | null;
          id?: string;
          spent_credits?: number;
          started_at?: string;
          started_by?: string | null;
          status?: string;
          steps?: number;
          stopped_by?: string | null;
        };
        Update: {
          cap_credits?: number;
          company_id?: string;
          ends_at?: string;
          finished_at?: string | null;
          id?: string;
          spent_credits?: number;
          started_at?: string;
          started_by?: string | null;
          status?: string;
          steps?: number;
          stopped_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "auto_sessions_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "auto_sessions_started_by_fkey";
            columns: ["started_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "auto_sessions_stopped_by_fkey";
            columns: ["stopped_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      autonomy_action_types: {
        Row: {
          customer_facing: boolean;
          external: boolean;
          key: string;
          label: string;
          legal: boolean;
          max_level: number;
          money: boolean;
          public_statement: boolean;
        };
        ComputedFields: never;
        Insert: {
          customer_facing?: boolean;
          external: boolean;
          key: string;
          label: string;
          legal?: boolean;
          max_level: number;
          money?: boolean;
          public_statement?: boolean;
        };
        Update: {
          customer_facing?: boolean;
          external?: boolean;
          key?: string;
          label?: string;
          legal?: boolean;
          max_level?: number;
          money?: boolean;
          public_statement?: boolean;
        };
        Relationships: [];
      };
      billing_products: {
        Row: {
          active: boolean;
          credits: number;
          kind: string;
          label: string;
          plan: Database["public"]["Enums"]["company_plan"] | null;
          price_gbp: number;
          product: string;
          stripe_price_id: string | null;
          studio_credits: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          credits: number;
          kind: string;
          label: string;
          plan?: Database["public"]["Enums"]["company_plan"] | null;
          price_gbp: number;
          product: string;
          stripe_price_id?: string | null;
          studio_credits?: number;
        };
        Update: {
          active?: boolean;
          credits?: number;
          kind?: string;
          label?: string;
          plan?: Database["public"]["Enums"]["company_plan"] | null;
          price_gbp?: number;
          product?: string;
          stripe_price_id?: string | null;
          studio_credits?: number;
        };
        Relationships: [];
      };
      bot_runs: {
        Row: {
          approval_id: string | null;
          bot_id: string;
          company_id: string;
          contact_id: string | null;
          created_at: string;
          credits: number;
          due_at: string;
          finished_at: string | null;
          id: string;
          period: string;
          reason: string | null;
          status: string;
          step: number;
        };
        ComputedFields: never;
        Insert: {
          approval_id?: string | null;
          bot_id: string;
          company_id: string;
          contact_id?: string | null;
          created_at?: string;
          credits?: number;
          due_at: string;
          finished_at?: string | null;
          id?: string;
          period?: string;
          reason?: string | null;
          status?: string;
          step: number;
        };
        Update: {
          approval_id?: string | null;
          bot_id?: string;
          company_id?: string;
          contact_id?: string | null;
          created_at?: string;
          credits?: number;
          due_at?: string;
          finished_at?: string | null;
          id?: string;
          period?: string;
          reason?: string | null;
          status?: string;
          step?: number;
        };
        Relationships: [
          {
            foreignKeyName: "bot_runs_approval_id_fkey";
            columns: ["approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bot_runs_bot_id_fkey";
            columns: ["bot_id"];
            isOneToOne: false;
            referencedRelation: "bots";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bot_runs_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bot_runs_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
        ];
      };
      bot_templates: {
        Row: {
          conditions: NonNullable<Json>;
          description: string;
          key: string;
          name: string;
          needs: string | null;
          sort: number;
          steps: NonNullable<Json>;
          trigger: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          conditions?: NonNullable<Json>;
          description: string;
          key: string;
          name: string;
          needs?: string | null;
          sort?: number;
          steps: NonNullable<Json>;
          trigger: NonNullable<Json>;
        };
        Update: {
          conditions?: NonNullable<Json>;
          description?: string;
          key?: string;
          name?: string;
          needs?: string | null;
          sort?: number;
          steps?: NonNullable<Json>;
          trigger?: NonNullable<Json>;
        };
        Relationships: [];
      };
      bots: {
        Row: {
          approval_level: string;
          approved_at: string | null;
          approved_by: string | null;
          cap_credits_week: number;
          company_id: string;
          conditions: NonNullable<Json>;
          created_at: string;
          created_by: string | null;
          enabled: boolean;
          enabled_at: string | null;
          id: string;
          name: string;
          steps: NonNullable<Json>;
          template: string;
          trigger: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          approval_level?: string;
          approved_at?: string | null;
          approved_by?: string | null;
          cap_credits_week?: number;
          company_id: string;
          conditions?: NonNullable<Json>;
          created_at?: string;
          created_by?: string | null;
          enabled?: boolean;
          enabled_at?: string | null;
          id?: string;
          name: string;
          steps: NonNullable<Json>;
          template: string;
          trigger: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          approval_level?: string;
          approved_at?: string | null;
          approved_by?: string | null;
          cap_credits_week?: number;
          company_id?: string;
          conditions?: NonNullable<Json>;
          created_at?: string;
          created_by?: string | null;
          enabled?: boolean;
          enabled_at?: string | null;
          id?: string;
          name?: string;
          steps?: NonNullable<Json>;
          template?: string;
          trigger?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bots_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bots_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bots_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bots_template_fkey";
            columns: ["template"];
            isOneToOne: false;
            referencedRelation: "bot_templates";
            referencedColumns: ["key"];
          },
        ];
      };
      briefs: {
        Row: {
          brief_date: string;
          company_id: string;
          content: string;
          created_at: string;
          facts: NonNullable<Json>;
          run_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          brief_date: string;
          company_id: string;
          content: string;
          created_at?: string;
          facts?: NonNullable<Json>;
          run_id?: string | null;
        };
        Update: {
          brief_date?: string;
          company_id?: string;
          content?: string;
          created_at?: string;
          facts?: NonNullable<Json>;
          run_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "briefs_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "briefs_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      calendar_connections: {
        Row: {
          account_email: string;
          company_id: string;
          created_at: string;
          id: string;
          last_synced_at: string | null;
          provider: string;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_email?: string;
          company_id: string;
          created_at?: string;
          id?: string;
          last_synced_at?: string | null;
          provider: string;
          status?: string;
          user_id: string;
        };
        Update: {
          account_email?: string;
          company_id?: string;
          created_at?: string;
          id?: string;
          last_synced_at?: string | null;
          provider?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "calendar_connections_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calendar_connections_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      calendar_events: {
        Row: {
          attendees: string[];
          bot_id: string | null;
          bot_note: string | null;
          bot_status: string;
          capture_id: string | null;
          company_id: string;
          connection_id: string;
          created_at: string;
          ends_at: string;
          external_id: string;
          id: string;
          meeting_url: string | null;
          record: boolean;
          series_id: string | null;
          starts_at: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          attendees?: string[];
          bot_id?: string | null;
          bot_note?: string | null;
          bot_status?: string;
          capture_id?: string | null;
          company_id: string;
          connection_id: string;
          created_at?: string;
          ends_at: string;
          external_id: string;
          id?: string;
          meeting_url?: string | null;
          record?: boolean;
          series_id?: string | null;
          starts_at: string;
          title?: string;
        };
        Update: {
          attendees?: string[];
          bot_id?: string | null;
          bot_note?: string | null;
          bot_status?: string;
          capture_id?: string | null;
          company_id?: string;
          connection_id?: string;
          created_at?: string;
          ends_at?: string;
          external_id?: string;
          id?: string;
          meeting_url?: string | null;
          record?: boolean;
          series_id?: string | null;
          starts_at?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "calendar_events_capture_id_fkey";
            columns: ["capture_id"];
            isOneToOne: false;
            referencedRelation: "captures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calendar_events_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calendar_events_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "calendar_connections";
            referencedColumns: ["id"];
          },
        ];
      };
      calendar_tokens: {
        Row: {
          connection_id: string;
          refresh_token: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          connection_id: string;
          refresh_token: string;
          updated_at?: string;
        };
        Update: {
          connection_id?: string;
          refresh_token?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "calendar_tokens_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: true;
            referencedRelation: "calendar_connections";
            referencedColumns: ["id"];
          },
        ];
      };
      call_sessions: {
        Row: {
          capture_id: string | null;
          company_id: string;
          contact_id: string | null;
          direction: string;
          duration_seconds: number | null;
          ended_at: string | null;
          external_id: string;
          from_number: string;
          id: string;
          phone_number_id: string | null;
          recorded: boolean;
          started_at: string;
          status: string;
          to_number: string;
        };
        ComputedFields: never;
        Insert: {
          capture_id?: string | null;
          company_id: string;
          contact_id?: string | null;
          direction?: string;
          duration_seconds?: number | null;
          ended_at?: string | null;
          external_id: string;
          from_number: string;
          id?: string;
          phone_number_id?: string | null;
          recorded?: boolean;
          started_at?: string;
          status?: string;
          to_number: string;
        };
        Update: {
          capture_id?: string | null;
          company_id?: string;
          contact_id?: string | null;
          direction?: string;
          duration_seconds?: number | null;
          ended_at?: string | null;
          external_id?: string;
          from_number?: string;
          id?: string;
          phone_number_id?: string | null;
          recorded?: boolean;
          started_at?: string;
          status?: string;
          to_number?: string;
        };
        Relationships: [
          {
            foreignKeyName: "call_sessions_capture_id_fkey";
            columns: ["capture_id"];
            isOneToOne: false;
            referencedRelation: "captures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_sessions_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_sessions_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_sessions_phone_number_id_fkey";
            columns: ["phone_number_id"];
            isOneToOne: false;
            referencedRelation: "phone_numbers";
            referencedColumns: ["id"];
          },
        ];
      };
      campaign_assets: {
        Row: {
          approval_id: string | null;
          body: string;
          campaign_id: string;
          channel: string;
          company_id: string;
          created_at: string;
          id: string;
          kind: string;
          link_id: string | null;
          scheduled_for: string | null;
          status: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          approval_id?: string | null;
          body: string;
          campaign_id: string;
          channel: string;
          company_id: string;
          created_at?: string;
          id?: string;
          kind: string;
          link_id?: string | null;
          scheduled_for?: string | null;
          status?: string;
          title?: string;
        };
        Update: {
          approval_id?: string | null;
          body?: string;
          campaign_id?: string;
          channel?: string;
          company_id?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          link_id?: string | null;
          scheduled_for?: string | null;
          status?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campaign_assets_approval_id_fkey";
            columns: ["approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campaign_assets_campaign_id_fkey";
            columns: ["campaign_id"];
            isOneToOne: false;
            referencedRelation: "campaign_results";
            referencedColumns: ["campaign_id"];
          },
          {
            foreignKeyName: "campaign_assets_campaign_id_fkey";
            columns: ["campaign_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campaign_assets_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campaign_assets_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "link_stats";
            referencedColumns: ["link_id"];
          },
          {
            foreignKeyName: "campaign_assets_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "tracked_links";
            referencedColumns: ["id"];
          },
        ];
      };
      campaigns: {
        Row: {
          approval_id: string | null;
          audience: string;
          budget_credits: number;
          budget_gbp: number | null;
          channels: string[];
          company_id: string;
          created_at: string;
          created_by: string | null;
          ends_on: string;
          goal: string;
          id: string;
          metric: string;
          name: string;
          plan: NonNullable<Json>;
          run_id: string | null;
          starts_on: string;
          status: string;
          target: number;
        };
        ComputedFields: never;
        Insert: {
          approval_id?: string | null;
          audience?: string;
          budget_credits?: number;
          budget_gbp?: number | null;
          channels?: string[];
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          ends_on: string;
          goal: string;
          id?: string;
          metric?: string;
          name: string;
          plan?: NonNullable<Json>;
          run_id?: string | null;
          starts_on: string;
          status?: string;
          target: number;
        };
        Update: {
          approval_id?: string | null;
          audience?: string;
          budget_credits?: number;
          budget_gbp?: number | null;
          channels?: string[];
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          ends_on?: string;
          goal?: string;
          id?: string;
          metric?: string;
          name?: string;
          plan?: NonNullable<Json>;
          run_id?: string | null;
          starts_on?: string;
          status?: string;
          target?: number;
        };
        Relationships: [
          {
            foreignKeyName: "campaigns_approval_id_fkey";
            columns: ["approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campaigns_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campaigns_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campaigns_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      capture_settings: {
        Row: {
          auto_accept_own_notes: boolean;
          company_id: string;
          daily_minutes_cap: number;
          keep_audio_days: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          auto_accept_own_notes?: boolean;
          company_id: string;
          daily_minutes_cap?: number;
          keep_audio_days?: number;
          updated_at?: string;
        };
        Update: {
          auto_accept_own_notes?: boolean;
          company_id?: string;
          daily_minutes_cap?: number;
          keep_audio_days?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "capture_settings_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      captures: {
        Row: {
          audio_delete_after: string | null;
          audio_deleted_at: string | null;
          audio_path: string | null;
          company_id: string;
          consent: string;
          created_at: string;
          created_by: string | null;
          duration_seconds: number | null;
          error: string | null;
          external_audio_url: string | null;
          id: string;
          job_id: string | null;
          participants: string[];
          source: string;
          status: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          audio_delete_after?: string | null;
          audio_deleted_at?: string | null;
          audio_path?: string | null;
          company_id: string;
          consent: string;
          created_at?: string;
          created_by?: string | null;
          duration_seconds?: number | null;
          error?: string | null;
          external_audio_url?: string | null;
          id?: string;
          job_id?: string | null;
          participants?: string[];
          source: string;
          status?: string;
          title?: string;
        };
        Update: {
          audio_delete_after?: string | null;
          audio_deleted_at?: string | null;
          audio_path?: string | null;
          company_id?: string;
          consent?: string;
          created_at?: string;
          created_by?: string | null;
          duration_seconds?: number | null;
          error?: string | null;
          external_audio_url?: string | null;
          id?: string;
          job_id?: string | null;
          participants?: string[];
          source?: string;
          status?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "captures_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "captures_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "captures_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "agent_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      chat_messages: {
        Row: {
          author_id: string | null;
          company_id: string;
          content: string;
          created_at: string;
          id: string;
          sender: Database["public"]["Enums"]["chat_sender"];
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          company_id: string;
          content: string;
          created_at?: string;
          id?: string;
          sender: Database["public"]["Enums"]["chat_sender"];
        };
        Update: {
          author_id?: string | null;
          company_id?: string;
          content?: string;
          created_at?: string;
          id?: string;
          sender?: Database["public"]["Enums"]["chat_sender"];
        };
        Relationships: [
          {
            foreignKeyName: "chat_messages_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chat_messages_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      cohort_companies: {
        Row: {
          cohort_id: string;
          company_id: string;
          created_at: string;
          credit_cap: number;
        };
        ComputedFields: never;
        Insert: {
          cohort_id: string;
          company_id: string;
          created_at?: string;
          credit_cap?: number;
        };
        Update: {
          cohort_id?: string;
          company_id?: string;
          created_at?: string;
          credit_cap?: number;
        };
        Relationships: [
          {
            foreignKeyName: "cohort_companies_cohort_id_fkey";
            columns: ["cohort_id"];
            isOneToOne: false;
            referencedRelation: "cohorts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cohort_companies_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      cohort_mentors: {
        Row: {
          cohort_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cohort_id: string;
          created_at?: string;
          user_id: string;
        };
        Update: {
          cohort_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cohort_mentors_cohort_id_fkey";
            columns: ["cohort_id"];
            isOneToOne: false;
            referencedRelation: "cohorts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cohort_mentors_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cohorts: {
        Row: {
          created_at: string;
          credit_pool: number;
          default_credit_cap: number;
          id: string;
          institution: string;
          institution_id: string | null;
          join_code: string | null;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          credit_pool?: number;
          default_credit_cap?: number;
          id?: string;
          institution: string;
          institution_id?: string | null;
          join_code?: string | null;
          name: string;
        };
        Update: {
          created_at?: string;
          credit_pool?: number;
          default_credit_cap?: number;
          id?: string;
          institution?: string;
          institution_id?: string | null;
          join_code?: string | null;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cohorts_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          },
        ];
      };
      commitments: {
        Row: {
          company_id: string;
          completed_at: string | null;
          contact_id: string | null;
          created_at: string;
          created_by: string | null;
          due_date: string;
          followup_approval_id: string | null;
          followup_draft: string | null;
          id: string;
          source_item_id: string | null;
          status: string;
          to_name: string;
          what: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          completed_at?: string | null;
          contact_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          due_date: string;
          followup_approval_id?: string | null;
          followup_draft?: string | null;
          id?: string;
          source_item_id?: string | null;
          status?: string;
          to_name: string;
          what: string;
        };
        Update: {
          company_id?: string;
          completed_at?: string | null;
          contact_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          due_date?: string;
          followup_approval_id?: string | null;
          followup_draft?: string | null;
          id?: string;
          source_item_id?: string | null;
          status?: string;
          to_name?: string;
          what?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commitments_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commitments_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commitments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commitments_followup_approval_id_fkey";
            columns: ["followup_approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commitments_source_item_id_fkey";
            columns: ["source_item_id"];
            isOneToOne: false;
            referencedRelation: "extracted_items";
            referencedColumns: ["id"];
          },
        ];
      };
      companies: {
        Row: {
          activation_definition: string | null;
          channels: string[];
          created_at: string;
          created_by: string | null;
          customer_type: Database["public"]["Enums"]["customer_type"];
          description: string;
          entry_path: Database["public"]["Enums"]["entry_path"];
          existing_website_url: string | null;
          goal_90d: string | null;
          google_business_url: string | null;
          id: string;
          name: string;
          plan: Database["public"]["Enums"]["company_plan"];
          sector: Database["public"]["Enums"]["sector_pack"];
          slug: string;
          social_handles: NonNullable<Json>;
          stage: Database["public"]["Enums"]["stage"];
          started_at: string;
          starting_stage: string | null;
          target_customer: string | null;
          updated_at: string;
          website_live_url: string;
          website_preview_url: string;
        };
        ComputedFields: never;
        Insert: {
          activation_definition?: string | null;
          channels?: string[];
          created_at?: string;
          created_by?: string | null;
          customer_type: Database["public"]["Enums"]["customer_type"];
          description?: string;
          entry_path?: Database["public"]["Enums"]["entry_path"];
          existing_website_url?: string | null;
          goal_90d?: string | null;
          google_business_url?: string | null;
          id?: string;
          name: string;
          plan?: Database["public"]["Enums"]["company_plan"];
          sector?: Database["public"]["Enums"]["sector_pack"];
          slug: string;
          social_handles?: NonNullable<Json>;
          stage?: Database["public"]["Enums"]["stage"];
          started_at?: string;
          starting_stage?: string | null;
          target_customer?: string | null;
          updated_at?: string;
          website_live_url?: string;
          website_preview_url?: string;
        };
        Update: {
          activation_definition?: string | null;
          channels?: string[];
          created_at?: string;
          created_by?: string | null;
          customer_type?: Database["public"]["Enums"]["customer_type"];
          description?: string;
          entry_path?: Database["public"]["Enums"]["entry_path"];
          existing_website_url?: string | null;
          goal_90d?: string | null;
          google_business_url?: string | null;
          id?: string;
          name?: string;
          plan?: Database["public"]["Enums"]["company_plan"];
          sector?: Database["public"]["Enums"]["sector_pack"];
          slug?: string;
          social_handles?: NonNullable<Json>;
          stage?: Database["public"]["Enums"]["stage"];
          started_at?: string;
          starting_stage?: string | null;
          target_customer?: string | null;
          updated_at?: string;
          website_live_url?: string;
          website_preview_url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "companies_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      company_automation: {
        Row: {
          company_id: string;
          nightly_cap_credits: number;
          nightly_enabled: boolean;
          updated_at: string;
          updated_by: string | null;
          voice_review_enabled: boolean;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          nightly_cap_credits?: number;
          nightly_enabled?: boolean;
          updated_at?: string;
          updated_by?: string | null;
          voice_review_enabled?: boolean;
        };
        Update: {
          company_id?: string;
          nightly_cap_credits?: number;
          nightly_enabled?: boolean;
          updated_at?: string;
          updated_by?: string | null;
          voice_review_enabled?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "company_automation_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "company_automation_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      company_members: {
        Row: {
          company_id: string;
          created_at: string;
          role: Database["public"]["Enums"]["member_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          role: Database["public"]["Enums"]["member_role"];
          user_id: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "company_members_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "company_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      company_sharing: {
        Row: {
          company_id: string;
          enabled: boolean;
          milestones: boolean;
          mrr: boolean;
          signups: boolean;
          stage: boolean;
          updated_at: string;
          visitors: boolean;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          enabled?: boolean;
          milestones?: boolean;
          mrr?: boolean;
          signups?: boolean;
          stage?: boolean;
          updated_at?: string;
          visitors?: boolean;
        };
        Update: {
          company_id?: string;
          enabled?: boolean;
          milestones?: boolean;
          mrr?: boolean;
          signups?: boolean;
          stage?: boolean;
          updated_at?: string;
          visitors?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "company_sharing_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      company_tax_relief: {
        Row: {
          advance_assurance: string;
          applied_on: string | null;
          company_id: string;
          decided_on: string | null;
          knowledge_intensive: boolean;
          reference: string;
          scheme: string;
          trade_started_on: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          advance_assurance?: string;
          applied_on?: string | null;
          company_id: string;
          decided_on?: string | null;
          knowledge_intensive?: boolean;
          reference?: string;
          scheme?: string;
          trade_started_on?: string | null;
          updated_at?: string;
        };
        Update: {
          advance_assurance?: string;
          applied_on?: string | null;
          company_id?: string;
          decided_on?: string | null;
          knowledge_intensive?: boolean;
          reference?: string;
          scheme?: string;
          trade_started_on?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "company_tax_relief_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      compliance_items: {
        Row: {
          category: string;
          company_id: string;
          created_at: string;
          due_date: string;
          id: string;
          source: string;
          status: Database["public"]["Enums"]["compliance_status"];
          statutory: boolean;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          company_id: string;
          created_at?: string;
          due_date: string;
          id?: string;
          source?: string;
          status?: Database["public"]["Enums"]["compliance_status"];
          statutory?: boolean;
          title: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          company_id?: string;
          created_at?: string;
          due_date?: string;
          id?: string;
          source?: string;
          status?: Database["public"]["Enums"]["compliance_status"];
          statutory?: boolean;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compliance_items_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      consents: {
        Row: {
          channel: string;
          company_id: string;
          contact_id: string;
          created_at: string;
          evidence: NonNullable<Json>;
          form_id: string | null;
          id: string;
          lawful_basis: string | null;
          purpose: string;
          recorded_by: string | null;
          source: string;
          status: string;
          wording: string | null;
        };
        ComputedFields: never;
        Insert: {
          channel?: string;
          company_id: string;
          contact_id: string;
          created_at?: string;
          evidence?: NonNullable<Json>;
          form_id?: string | null;
          id?: string;
          lawful_basis?: string | null;
          purpose: string;
          recorded_by?: string | null;
          source: string;
          status: string;
          wording?: string | null;
        };
        Update: {
          channel?: string;
          company_id?: string;
          contact_id?: string;
          created_at?: string;
          evidence?: NonNullable<Json>;
          form_id?: string | null;
          id?: string;
          lawful_basis?: string | null;
          purpose?: string;
          recorded_by?: string | null;
          source?: string;
          status?: string;
          wording?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "consents_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "consents_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "consents_form_id_fkey";
            columns: ["form_id"];
            isOneToOne: false;
            referencedRelation: "forms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "consents_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      contacts: {
        Row: {
          company_id: string;
          created_at: string;
          email: string;
          id: string;
          kind: Database["public"]["Enums"]["contact_kind"];
          last_contact_at: string | null;
          name: string;
          phone: string | null;
          source: string;
          value: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          email?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["contact_kind"];
          last_contact_at?: string | null;
          name: string;
          phone?: string | null;
          source?: string;
          value?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          email?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["contact_kind"];
          last_contact_at?: string | null;
          name?: string;
          phone?: string | null;
          source?: string;
          value?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contacts_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      credit_config: {
        Row: {
          call_usd_per_minute: number;
          credit_value_gbp: number;
          fx_gbp: number;
          id: boolean;
          markup: number;
          notetaker_usd_per_minute: number;
          plan_expiry: string;
          topup_expiry: string;
          transcription_usd_per_minute: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          call_usd_per_minute?: number;
          credit_value_gbp?: number;
          fx_gbp?: number;
          id?: boolean;
          markup?: number;
          notetaker_usd_per_minute?: number;
          plan_expiry?: string;
          topup_expiry?: string;
          transcription_usd_per_minute?: number;
          updated_at?: string;
        };
        Update: {
          call_usd_per_minute?: number;
          credit_value_gbp?: number;
          fx_gbp?: number;
          id?: boolean;
          markup?: number;
          notetaker_usd_per_minute?: number;
          plan_expiry?: string;
          topup_expiry?: string;
          transcription_usd_per_minute?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      credit_ledger: {
        Row: {
          amount: number;
          bucket: Database["public"]["Enums"]["credit_bucket"] | null;
          cohort_id: string | null;
          company_id: string;
          created_at: string;
          entry_type: Database["public"]["Enums"]["ledger_entry_type"];
          expires_at: string | null;
          id: string;
          idempotency_key: string | null;
          lot_id: string | null;
          note: string;
          run_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          bucket?: Database["public"]["Enums"]["credit_bucket"] | null;
          cohort_id?: string | null;
          company_id: string;
          created_at?: string;
          entry_type: Database["public"]["Enums"]["ledger_entry_type"];
          expires_at?: string | null;
          id?: string;
          idempotency_key?: string | null;
          lot_id?: string | null;
          note?: string;
          run_id?: string | null;
        };
        Update: {
          amount?: number;
          bucket?: Database["public"]["Enums"]["credit_bucket"] | null;
          cohort_id?: string | null;
          company_id?: string;
          created_at?: string;
          entry_type?: Database["public"]["Enums"]["ledger_entry_type"];
          expires_at?: string | null;
          id?: string;
          idempotency_key?: string | null;
          lot_id?: string | null;
          note?: string;
          run_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "credit_ledger_cohort_id_fkey";
            columns: ["cohort_id"];
            isOneToOne: false;
            referencedRelation: "cohorts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credit_ledger_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credit_ledger_lot_id_fkey";
            columns: ["lot_id"];
            isOneToOne: false;
            referencedRelation: "credit_ledger";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credit_ledger_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      document_versions: {
        Row: {
          company_id: string;
          content: string;
          created_at: string;
          document_id: string;
          id: string;
          run_id: string | null;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          content: string;
          created_at?: string;
          document_id: string;
          id?: string;
          run_id?: string | null;
          version: number;
        };
        Update: {
          company_id?: string;
          content?: string;
          created_at?: string;
          document_id?: string;
          id?: string;
          run_id?: string | null;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "document_versions_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_versions_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "document_versions_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      documents: {
        Row: {
          company_id: string;
          created_at: string;
          id: string;
          outcomes: Json | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          id?: string;
          outcomes?: Json | null;
          title: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          id?: string;
          outcomes?: Json | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "documents_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      email_messages: {
        Row: {
          body: string;
          company_id: string;
          created_at: string;
          direction: Database["public"]["Enums"]["email_direction"];
          external_id: string | null;
          id: string;
          provider_message_id: string | null;
          thread_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          company_id: string;
          created_at?: string;
          direction: Database["public"]["Enums"]["email_direction"];
          external_id?: string | null;
          id?: string;
          provider_message_id?: string | null;
          thread_id: string;
        };
        Update: {
          body?: string;
          company_id?: string;
          created_at?: string;
          direction?: Database["public"]["Enums"]["email_direction"];
          external_id?: string | null;
          id?: string;
          provider_message_id?: string | null;
          thread_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "email_messages_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "email_messages_thread_id_fkey";
            columns: ["thread_id"];
            isOneToOne: false;
            referencedRelation: "email_threads";
            referencedColumns: ["id"];
          },
        ];
      };
      email_threads: {
        Row: {
          address: string;
          channel: string;
          company_id: string;
          contact_name: string;
          created_at: string;
          external_id: string | null;
          external_url: string | null;
          id: string;
          mode: Database["public"]["Enums"]["email_mode"];
          platform: string | null;
          rating: number | null;
          subject: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string;
          channel?: string;
          company_id: string;
          contact_name?: string;
          created_at?: string;
          external_id?: string | null;
          external_url?: string | null;
          id?: string;
          mode: Database["public"]["Enums"]["email_mode"];
          platform?: string | null;
          rating?: number | null;
          subject: string;
        };
        Update: {
          address?: string;
          channel?: string;
          company_id?: string;
          contact_name?: string;
          created_at?: string;
          external_id?: string | null;
          external_url?: string | null;
          id?: string;
          mode?: Database["public"]["Enums"]["email_mode"];
          platform?: string | null;
          rating?: number | null;
          subject?: string;
        };
        Relationships: [
          {
            foreignKeyName: "email_threads_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      equity_events: {
        Row: {
          company_id: string;
          compliance_item_id: string | null;
          created_at: string;
          created_by: string | null;
          effective_date: string;
          from_stakeholder_id: string | null;
          id: string;
          instrument_id: string | null;
          kind: string;
          note: string;
          on_incorporation: boolean;
          option_grant_id: string | null;
          price_per_share_pence: number | null;
          quantity: number;
          recorded_at: string | null;
          recorded_by: string | null;
          reverses_event_id: string | null;
          share_class_id: string;
          status: string;
          tax_relief: string;
          to_stakeholder_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          compliance_item_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          effective_date: string;
          from_stakeholder_id?: string | null;
          id?: string;
          instrument_id?: string | null;
          kind: string;
          note?: string;
          on_incorporation?: boolean;
          option_grant_id?: string | null;
          price_per_share_pence?: number | null;
          quantity: number;
          recorded_at?: string | null;
          recorded_by?: string | null;
          reverses_event_id?: string | null;
          share_class_id: string;
          status?: string;
          tax_relief?: string;
          to_stakeholder_id?: string | null;
        };
        Update: {
          company_id?: string;
          compliance_item_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          effective_date?: string;
          from_stakeholder_id?: string | null;
          id?: string;
          instrument_id?: string | null;
          kind?: string;
          note?: string;
          on_incorporation?: boolean;
          option_grant_id?: string | null;
          price_per_share_pence?: number | null;
          quantity?: number;
          recorded_at?: string | null;
          recorded_by?: string | null;
          reverses_event_id?: string | null;
          share_class_id?: string;
          status?: string;
          tax_relief?: string;
          to_stakeholder_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "equity_events_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equity_events_compliance_item_id_fkey";
            columns: ["compliance_item_id"];
            isOneToOne: false;
            referencedRelation: "compliance_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equity_events_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equity_events_from_stakeholder_id_fkey";
            columns: ["from_stakeholder_id"];
            isOneToOne: false;
            referencedRelation: "stakeholders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equity_events_instrument_id_fkey";
            columns: ["instrument_id"];
            isOneToOne: false;
            referencedRelation: "instruments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equity_events_option_grant_id_fkey";
            columns: ["option_grant_id"];
            isOneToOne: false;
            referencedRelation: "option_grants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equity_events_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equity_events_reverses_event_id_fkey";
            columns: ["reverses_event_id"];
            isOneToOne: true;
            referencedRelation: "equity_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equity_events_share_class_id_fkey";
            columns: ["share_class_id"];
            isOneToOne: false;
            referencedRelation: "share_classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equity_events_to_stakeholder_id_fkey";
            columns: ["to_stakeholder_id"];
            isOneToOne: false;
            referencedRelation: "stakeholders";
            referencedColumns: ["id"];
          },
        ];
      };
      error_events: {
        Row: {
          company_id: string | null;
          context: NonNullable<Json>;
          created_at: string;
          id: number;
          level: string;
          message: string;
          source: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          company_id?: string | null;
          context?: NonNullable<Json>;
          created_at?: string;
          id?: never;
          level?: string;
          message: string;
          source: string;
          user_id?: string | null;
        };
        Update: {
          company_id?: string | null;
          context?: NonNullable<Json>;
          created_at?: string;
          id?: never;
          level?: string;
          message?: string;
          source?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "error_events_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "error_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      evidence_items: {
        Row: {
          company_id: string;
          created_at: string;
          data: NonNullable<Json>;
          id: string;
          status: Database["public"]["Enums"]["assumption_status"] | null;
          title: string;
          type: Database["public"]["Enums"]["evidence_type"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          status?: Database["public"]["Enums"]["assumption_status"] | null;
          title: string;
          type: Database["public"]["Enums"]["evidence_type"];
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          status?: Database["public"]["Enums"]["assumption_status"] | null;
          title?: string;
          type?: Database["public"]["Enums"]["evidence_type"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "evidence_items_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      extracted_items: {
        Row: {
          at_seconds: number | null;
          capture_id: string;
          company_id: string;
          confidence: number;
          contact_id: string | null;
          contact_name: string | null;
          created_at: string;
          decided_at: string | null;
          decided_by: string | null;
          department: Database["public"]["Enums"]["pillar"] | null;
          due_date: string | null;
          id: string;
          kind: string;
          match_task_id: string | null;
          owner: string | null;
          owner_id: string | null;
          owner_name: string | null;
          quote: string | null;
          routed: NonNullable<Json>;
          run_id: string | null;
          sensitive: boolean;
          shared: boolean;
          status: string;
          text: string;
        };
        ComputedFields: never;
        Insert: {
          at_seconds?: number | null;
          capture_id: string;
          company_id: string;
          confidence: number;
          contact_id?: string | null;
          contact_name?: string | null;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          department?: Database["public"]["Enums"]["pillar"] | null;
          due_date?: string | null;
          id?: string;
          kind: string;
          match_task_id?: string | null;
          owner?: string | null;
          owner_id?: string | null;
          owner_name?: string | null;
          quote?: string | null;
          routed?: NonNullable<Json>;
          run_id?: string | null;
          sensitive?: boolean;
          shared?: boolean;
          status?: string;
          text: string;
        };
        Update: {
          at_seconds?: number | null;
          capture_id?: string;
          company_id?: string;
          confidence?: number;
          contact_id?: string | null;
          contact_name?: string | null;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          department?: Database["public"]["Enums"]["pillar"] | null;
          due_date?: string | null;
          id?: string;
          kind?: string;
          match_task_id?: string | null;
          owner?: string | null;
          owner_id?: string | null;
          owner_name?: string | null;
          quote?: string | null;
          routed?: NonNullable<Json>;
          run_id?: string | null;
          sensitive?: boolean;
          shared?: boolean;
          status?: string;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "extracted_items_capture_id_fkey";
            columns: ["capture_id"];
            isOneToOne: false;
            referencedRelation: "captures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "extracted_items_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "extracted_items_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "extracted_items_decided_by_fkey";
            columns: ["decided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "extracted_items_match_task_id_fkey";
            columns: ["match_task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "extracted_items_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "extracted_items_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      feedback: {
        Row: {
          body: string;
          capture_id: string | null;
          company_id: string;
          contact_id: string | null;
          created_at: string;
          id: string;
          rating: number | null;
          request_id: string | null;
          sentiment: string | null;
          source: string;
          theme: string | null;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          capture_id?: string | null;
          company_id: string;
          contact_id?: string | null;
          created_at?: string;
          id?: string;
          rating?: number | null;
          request_id?: string | null;
          sentiment?: string | null;
          source: string;
          theme?: string | null;
        };
        Update: {
          body?: string;
          capture_id?: string | null;
          company_id?: string;
          contact_id?: string | null;
          created_at?: string;
          id?: string;
          rating?: number | null;
          request_id?: string | null;
          sentiment?: string | null;
          source?: string;
          theme?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_capture_id_fkey";
            columns: ["capture_id"];
            isOneToOne: false;
            referencedRelation: "captures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: true;
            referencedRelation: "feedback_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      feedback_requests: {
        Row: {
          approval_id: string | null;
          company_id: string;
          contact_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          responded_at: string | null;
          status: string;
          token: string;
          trigger: string;
        };
        ComputedFields: never;
        Insert: {
          approval_id?: string | null;
          company_id: string;
          contact_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          responded_at?: string | null;
          status?: string;
          token?: string;
          trigger: string;
        };
        Update: {
          approval_id?: string | null;
          company_id?: string;
          contact_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          responded_at?: string | null;
          status?: string;
          token?: string;
          trigger?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_requests_approval_id_fkey";
            columns: ["approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_requests_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_requests_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_requests_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      forms: {
        Row: {
          ask_phone: boolean;
          company_id: string;
          created_at: string;
          enabled: boolean;
          id: string;
          intro: string;
          marketing_wording: string;
          name: string;
          privacy_url: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ask_phone?: boolean;
          company_id: string;
          created_at?: string;
          enabled?: boolean;
          id?: string;
          intro?: string;
          marketing_wording?: string;
          name?: string;
          privacy_url?: string | null;
          updated_at?: string;
        };
        Update: {
          ask_phone?: boolean;
          company_id?: string;
          created_at?: string;
          enabled?: boolean;
          id?: string;
          intro?: string;
          marketing_wording?: string;
          name?: string;
          privacy_url?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "forms_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      founder_vesting: {
        Row: {
          cliff_months: number;
          company_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          leaver_terms: string;
          note: string;
          shares: number;
          stakeholder_id: string;
          total_months: number;
          vesting_start: string;
        };
        ComputedFields: never;
        Insert: {
          cliff_months?: number;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          leaver_terms?: string;
          note?: string;
          shares: number;
          stakeholder_id: string;
          total_months?: number;
          vesting_start: string;
        };
        Update: {
          cliff_months?: number;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          leaver_terms?: string;
          note?: string;
          shares?: number;
          stakeholder_id?: string;
          total_months?: number;
          vesting_start?: string;
        };
        Relationships: [
          {
            foreignKeyName: "founder_vesting_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "founder_vesting_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "founder_vesting_stakeholder_id_fkey";
            columns: ["stakeholder_id"];
            isOneToOne: true;
            referencedRelation: "stakeholders";
            referencedColumns: ["id"];
          },
        ];
      };
      gate_comments: {
        Row: {
          author_id: string;
          body: string;
          company_id: string;
          created_at: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          body: string;
          company_id: string;
          created_at?: string;
          id?: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          company_id?: string;
          created_at?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gate_comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gate_comments_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      grants: {
        Row: {
          amount: string;
          company_id: string;
          created_at: string;
          deadline: string | null;
          id: string;
          name: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: string;
          company_id: string;
          created_at?: string;
          deadline?: string | null;
          id?: string;
          name: string;
          status?: string;
        };
        Update: {
          amount?: string;
          company_id?: string;
          created_at?: string;
          deadline?: string | null;
          id?: string;
          name?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "grants_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      hq_layouts: {
        Row: {
          layout: NonNullable<Json>;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          layout: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          layout?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "hq_layouts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      hub_pages: {
        Row: {
          bio: string;
          company_id: string;
          enabled: boolean;
          headline: string;
          links: NonNullable<Json>;
          show_form: boolean;
          show_socials: boolean;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bio?: string;
          company_id: string;
          enabled?: boolean;
          headline?: string;
          links?: NonNullable<Json>;
          show_form?: boolean;
          show_socials?: boolean;
          slug: string;
          updated_at?: string;
        };
        Update: {
          bio?: string;
          company_id?: string;
          enabled?: boolean;
          headline?: string;
          links?: NonNullable<Json>;
          show_form?: boolean;
          show_socials?: boolean;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "hub_pages_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      ideas: {
        Row: {
          company_id: string;
          created_at: string;
          created_by: string | null;
          evidence_item_id: string | null;
          evidence_plan: string | null;
          id: string;
          source_item_id: string | null;
          status: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          evidence_item_id?: string | null;
          evidence_plan?: string | null;
          id?: string;
          source_item_id?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          evidence_item_id?: string | null;
          evidence_plan?: string | null;
          id?: string;
          source_item_id?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ideas_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ideas_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ideas_evidence_item_id_fkey";
            columns: ["evidence_item_id"];
            isOneToOne: false;
            referencedRelation: "evidence_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ideas_source_item_id_fkey";
            columns: ["source_item_id"];
            isOneToOne: false;
            referencedRelation: "extracted_items";
            referencedColumns: ["id"];
          },
        ];
      };
      inbox_items: {
        Row: {
          approval_id: string | null;
          category: string | null;
          channel: string;
          company_id: string;
          contact_id: string | null;
          created_at: string;
          flags: NonNullable<Json>;
          id: string;
          language: string | null;
          message_id: string;
          mode: Database["public"]["Enums"]["response_mode"] | null;
          processed_at: string | null;
          reason: string | null;
          sentiment: string | null;
          status: string;
          thread_id: string;
          urgency: string | null;
        };
        ComputedFields: never;
        Insert: {
          approval_id?: string | null;
          category?: string | null;
          channel?: string;
          company_id: string;
          contact_id?: string | null;
          created_at?: string;
          flags?: NonNullable<Json>;
          id?: string;
          language?: string | null;
          message_id: string;
          mode?: Database["public"]["Enums"]["response_mode"] | null;
          processed_at?: string | null;
          reason?: string | null;
          sentiment?: string | null;
          status?: string;
          thread_id: string;
          urgency?: string | null;
        };
        Update: {
          approval_id?: string | null;
          category?: string | null;
          channel?: string;
          company_id?: string;
          contact_id?: string | null;
          created_at?: string;
          flags?: NonNullable<Json>;
          id?: string;
          language?: string | null;
          message_id?: string;
          mode?: Database["public"]["Enums"]["response_mode"] | null;
          processed_at?: string | null;
          reason?: string | null;
          sentiment?: string | null;
          status?: string;
          thread_id?: string;
          urgency?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "inbox_items_approval_id_fkey";
            columns: ["approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inbox_items_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inbox_items_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inbox_items_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: true;
            referencedRelation: "email_messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inbox_items_thread_id_fkey";
            columns: ["thread_id"];
            isOneToOne: false;
            referencedRelation: "email_threads";
            referencedColumns: ["id"];
          },
        ];
      };
      institution_members: {
        Row: {
          created_at: string;
          institution_id: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          institution_id: string;
          role: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          institution_id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "institution_members_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "institution_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      institution_sharing: {
        Row: {
          company_id: string;
          institution_id: string;
          share_raised: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          institution_id: string;
          share_raised?: boolean;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          institution_id?: string;
          share_raised?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "institution_sharing_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "institution_sharing_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          },
        ];
      };
      institutions: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          name: string;
          tto_email: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind?: string;
          name: string;
          tto_email?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          name?: string;
          tto_email?: string;
        };
        Relationships: [];
      };
      instruments: {
        Row: {
          company_id: string;
          created_at: string;
          created_by: string | null;
          discount_pct: number;
          holder_id: string;
          id: string;
          interest_pct: number;
          issue_date: string;
          kind: string;
          longstop_date: string | null;
          note: string;
          principal_pence: number;
          share_class_id: string | null;
          status: string;
          valuation_cap_pence: number | null;
          warrant_price_pence: number | null;
          warrant_shares: number | null;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          discount_pct?: number;
          holder_id: string;
          id?: string;
          interest_pct?: number;
          issue_date: string;
          kind: string;
          longstop_date?: string | null;
          note?: string;
          principal_pence?: number;
          share_class_id?: string | null;
          status?: string;
          valuation_cap_pence?: number | null;
          warrant_price_pence?: number | null;
          warrant_shares?: number | null;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          discount_pct?: number;
          holder_id?: string;
          id?: string;
          interest_pct?: number;
          issue_date?: string;
          kind?: string;
          longstop_date?: string | null;
          note?: string;
          principal_pence?: number;
          share_class_id?: string | null;
          status?: string;
          valuation_cap_pence?: number | null;
          warrant_price_pence?: number | null;
          warrant_shares?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "instruments_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "instruments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "instruments_holder_id_fkey";
            columns: ["holder_id"];
            isOneToOne: false;
            referencedRelation: "stakeholders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "instruments_share_class_id_fkey";
            columns: ["share_class_id"];
            isOneToOne: false;
            referencedRelation: "share_classes";
            referencedColumns: ["id"];
          },
        ];
      };
      integration_secrets: {
        Row: {
          company_id: string;
          provider: string;
          secret: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          provider: string;
          secret: string;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          provider?: string;
          secret?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "integration_secrets_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      integration_settings: {
        Row: {
          company_id: string;
          config: NonNullable<Json>;
          enabled: boolean;
          provider: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          config?: NonNullable<Json>;
          enabled?: boolean;
          provider: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          company_id?: string;
          config?: NonNullable<Json>;
          enabled?: boolean;
          provider?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "integration_settings_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "integration_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      investors: {
        Row: {
          company_id: string;
          created_at: string;
          firm: string;
          id: string;
          name: string;
          notes: string;
          stage: Database["public"]["Enums"]["investor_stage"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          firm?: string;
          id?: string;
          name: string;
          notes?: string;
          stage?: Database["public"]["Enums"]["investor_stage"];
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          firm?: string;
          id?: string;
          name?: string;
          notes?: string;
          stage?: Database["public"]["Enums"]["investor_stage"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "investors_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      job_types: {
        Row: {
          cap_credits: number;
          default_agent: string | null;
          estimate_credits: number;
          fallback_agent: string | null;
          job_type: string;
          label: string;
          pillar: Database["public"]["Enums"]["pillar"];
          studio: boolean;
          tier: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cap_credits: number;
          default_agent?: string | null;
          estimate_credits: number;
          fallback_agent?: string | null;
          job_type: string;
          label: string;
          pillar: Database["public"]["Enums"]["pillar"];
          studio?: boolean;
          tier: string;
          updated_at?: string;
        };
        Update: {
          cap_credits?: number;
          default_agent?: string | null;
          estimate_credits?: number;
          fallback_agent?: string | null;
          job_type?: string;
          label?: string;
          pillar?: Database["public"]["Enums"]["pillar"];
          studio?: boolean;
          tier?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "job_types_default_agent_fkey";
            columns: ["default_agent"];
            isOneToOne: false;
            referencedRelation: "agent_catalogue";
            referencedColumns: ["key"];
          },
          {
            foreignKeyName: "job_types_fallback_agent_fkey";
            columns: ["fallback_agent"];
            isOneToOne: false;
            referencedRelation: "agent_catalogue";
            referencedColumns: ["key"];
          },
        ];
      };
      leads: {
        Row: {
          campaign: string;
          channel: string;
          company_id: string;
          contact_id: string;
          created_at: string;
          form_id: string | null;
          id: string;
          link_id: string | null;
          message: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          campaign?: string;
          channel?: string;
          company_id: string;
          contact_id: string;
          created_at?: string;
          form_id?: string | null;
          id?: string;
          link_id?: string | null;
          message?: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          campaign?: string;
          channel?: string;
          company_id?: string;
          contact_id?: string;
          created_at?: string;
          form_id?: string | null;
          id?: string;
          link_id?: string | null;
          message?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "leads_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_form_id_fkey";
            columns: ["form_id"];
            isOneToOne: false;
            referencedRelation: "forms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "link_stats";
            referencedColumns: ["link_id"];
          },
          {
            foreignKeyName: "leads_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "tracked_links";
            referencedColumns: ["id"];
          },
        ];
      };
      link_clicks: {
        Row: {
          clicked_at: string;
          company_id: string;
          country: string | null;
          device: string;
          id: number;
          link_id: string;
          referrer_host: string | null;
        };
        ComputedFields: never;
        Insert: {
          clicked_at?: string;
          company_id: string;
          country?: string | null;
          device?: string;
          id?: never;
          link_id: string;
          referrer_host?: string | null;
        };
        Update: {
          clicked_at?: string;
          company_id?: string;
          country?: string | null;
          device?: string;
          id?: never;
          link_id?: string;
          referrer_host?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "link_clicks_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "link_clicks_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "link_stats";
            referencedColumns: ["link_id"];
          },
          {
            foreignKeyName: "link_clicks_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "tracked_links";
            referencedColumns: ["id"];
          },
        ];
      };
      listening_settings: {
        Row: {
          company_id: string;
          feedback_delay_days: number;
          feedback_requests: boolean;
          last_synced_at: string | null;
          reviews: boolean;
          social_comments: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          feedback_delay_days?: number;
          feedback_requests?: boolean;
          last_synced_at?: string | null;
          reviews?: boolean;
          social_comments?: boolean;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          feedback_delay_days?: number;
          feedback_requests?: boolean;
          last_synced_at?: string | null;
          reviews?: boolean;
          social_comments?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listening_settings_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      media_assets: {
        Row: {
          company_id: string;
          created_at: string;
          id: string;
          job_id: string | null;
          kind: Database["public"]["Enums"]["media_kind"];
          reason: string | null;
          status: Database["public"]["Enums"]["media_status"];
          title: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          id?: string;
          job_id?: string | null;
          kind: Database["public"]["Enums"]["media_kind"];
          reason?: string | null;
          status?: Database["public"]["Enums"]["media_status"];
          title: string;
          url?: string | null;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          id?: string;
          job_id?: string | null;
          kind?: Database["public"]["Enums"]["media_kind"];
          reason?: string | null;
          status?: Database["public"]["Enums"]["media_status"];
          title?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "media_assets_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_assets_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "agent_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      memory_facts: {
        Row: {
          approved_by: string | null;
          company_id: string;
          created_at: string;
          fact: string;
          id: string;
          source_item_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          approved_by?: string | null;
          company_id: string;
          created_at?: string;
          fact: string;
          id?: string;
          source_item_id?: string | null;
        };
        Update: {
          approved_by?: string | null;
          company_id?: string;
          created_at?: string;
          fact?: string;
          id?: string;
          source_item_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "memory_facts_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memory_facts_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memory_facts_source_item_id_fkey";
            columns: ["source_item_id"];
            isOneToOne: false;
            referencedRelation: "extracted_items";
            referencedColumns: ["id"];
          },
        ];
      };
      metrics_daily: {
        Row: {
          activated: number;
          company_id: string;
          date: string;
          mrr: number;
          paying_customers: number;
          signups: number;
          visitors: number;
        };
        ComputedFields: never;
        Insert: {
          activated?: number;
          company_id: string;
          date: string;
          mrr?: number;
          paying_customers?: number;
          signups?: number;
          visitors?: number;
        };
        Update: {
          activated?: number;
          company_id?: string;
          date?: string;
          mrr?: number;
          paying_customers?: number;
          signups?: number;
          visitors?: number;
        };
        Relationships: [
          {
            foreignKeyName: "metrics_daily_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      model_prices: {
        Row: {
          input_per_mtok: number;
          model: string;
          output_per_mtok: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          input_per_mtok: number;
          model: string;
          output_per_mtok: number;
          updated_at?: string;
        };
        Update: {
          input_per_mtok?: number;
          model?: string;
          output_per_mtok?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      network_connections: {
        Row: {
          company_id: string;
          connected: boolean;
          connected_at: string | null;
          connected_by: string | null;
          disconnected_at: string | null;
          fields: string[];
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          connected?: boolean;
          connected_at?: string | null;
          connected_by?: string | null;
          disconnected_at?: string | null;
          fields?: string[];
        };
        Update: {
          company_id?: string;
          connected?: boolean;
          connected_at?: string | null;
          connected_by?: string | null;
          disconnected_at?: string | null;
          fields?: string[];
        };
        Relationships: [
          {
            foreignKeyName: "network_connections_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "network_connections_connected_by_fkey";
            columns: ["connected_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      network_requests: {
        Row: {
          academic_credit: boolean;
          closes_on: string | null;
          commitment: string;
          company_id: string;
          created_at: string;
          created_by: string | null;
          description: string;
          external_ref: string | null;
          id: string;
          kind: string;
          pay: string;
          pillar: string | null;
          skills: string[];
          status: string;
          submitted_at: string | null;
          synced_at: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          academic_credit?: boolean;
          closes_on?: string | null;
          commitment?: string;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          external_ref?: string | null;
          id?: string;
          kind: string;
          pay?: string;
          pillar?: string | null;
          skills?: string[];
          status?: string;
          submitted_at?: string | null;
          synced_at?: string | null;
          title: string;
        };
        Update: {
          academic_credit?: boolean;
          closes_on?: string | null;
          commitment?: string;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          external_ref?: string | null;
          id?: string;
          kind?: string;
          pay?: string;
          pillar?: string | null;
          skills?: string[];
          status?: string;
          submitted_at?: string | null;
          synced_at?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "network_requests_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "network_requests_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notetaker_series: {
        Row: {
          company_id: string;
          connection_id: string;
          created_at: string;
          created_by: string | null;
          series_id: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          connection_id: string;
          created_at?: string;
          created_by?: string | null;
          series_id: string;
        };
        Update: {
          company_id?: string;
          connection_id?: string;
          created_at?: string;
          created_by?: string | null;
          series_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notetaker_series_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notetaker_series_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "calendar_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notetaker_series_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      option_grants: {
        Row: {
          acceleration: string;
          cliff_months: number;
          company_id: string;
          compliance_item_id: string | null;
          created_at: string;
          created_by: string | null;
          exercise_price_pence: number;
          grant_date: string;
          hmrc_notified_on: string | null;
          holder_id: string;
          id: string;
          lapse_reason: string;
          lapsed_on: string | null;
          lapsed_quantity: number;
          note: string;
          quantity: number;
          scheme_id: string;
          total_months: number;
          vest_every_months: number;
          vesting_start: string;
        };
        ComputedFields: never;
        Insert: {
          acceleration?: string;
          cliff_months?: number;
          company_id: string;
          compliance_item_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          exercise_price_pence: number;
          grant_date: string;
          hmrc_notified_on?: string | null;
          holder_id: string;
          id?: string;
          lapse_reason?: string;
          lapsed_on?: string | null;
          lapsed_quantity?: number;
          note?: string;
          quantity: number;
          scheme_id: string;
          total_months?: number;
          vest_every_months?: number;
          vesting_start: string;
        };
        Update: {
          acceleration?: string;
          cliff_months?: number;
          company_id?: string;
          compliance_item_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          exercise_price_pence?: number;
          grant_date?: string;
          hmrc_notified_on?: string | null;
          holder_id?: string;
          id?: string;
          lapse_reason?: string;
          lapsed_on?: string | null;
          lapsed_quantity?: number;
          note?: string;
          quantity?: number;
          scheme_id?: string;
          total_months?: number;
          vest_every_months?: number;
          vesting_start?: string;
        };
        Relationships: [
          {
            foreignKeyName: "option_grants_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "option_grants_compliance_item_id_fkey";
            columns: ["compliance_item_id"];
            isOneToOne: false;
            referencedRelation: "compliance_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "option_grants_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "option_grants_holder_id_fkey";
            columns: ["holder_id"];
            isOneToOne: false;
            referencedRelation: "stakeholders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "option_grants_scheme_id_fkey";
            columns: ["scheme_id"];
            isOneToOne: false;
            referencedRelation: "option_schemes";
            referencedColumns: ["id"];
          },
        ];
      };
      option_schemes: {
        Row: {
          company_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          kind: string;
          name: string;
          pool_size: number;
          share_class_id: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          kind: string;
          name: string;
          pool_size: number;
          share_class_id: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          kind?: string;
          name?: string;
          pool_size?: number;
          share_class_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "option_schemes_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "option_schemes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "option_schemes_share_class_id_fkey";
            columns: ["share_class_id"];
            isOneToOne: false;
            referencedRelation: "share_classes";
            referencedColumns: ["id"];
          },
        ];
      };
      phone_numbers: {
        Row: {
          company_id: string;
          created_at: string;
          forward_to: string | null;
          id: string;
          number: string;
          provider: string;
          recording_notice: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          forward_to?: string | null;
          id?: string;
          number: string;
          provider: string;
          recording_notice?: string;
          status?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          forward_to?: string | null;
          id?: string;
          number?: string;
          provider?: string;
          recording_notice?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "phone_numbers_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_integrations: {
        Row: {
          checked_at: string;
          configured: boolean;
          mode: string;
          provider: string;
        };
        ComputedFields: never;
        Insert: {
          checked_at?: string;
          configured?: boolean;
          mode?: string;
          provider: string;
        };
        Update: {
          checked_at?: string;
          configured?: boolean;
          mode?: string;
          provider?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          is_admin: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          full_name?: string;
          id: string;
          is_admin?: boolean;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          is_admin?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      rate_limit_hits: {
        Row: {
          hits: number;
          key: string;
          window_start: string;
        };
        ComputedFields: never;
        Insert: {
          hits?: number;
          key: string;
          window_start: string;
        };
        Update: {
          hits?: number;
          key?: string;
          window_start?: string;
        };
        Relationships: [];
      };
      relief_limits: {
        Row: {
          key: string;
          label: string;
          source: string;
          unit: string;
          value: number;
          verified_on: string | null;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          label: string;
          source?: string;
          unit: string;
          value: number;
          verified_on?: string | null;
        };
        Update: {
          key?: string;
          label?: string;
          source?: string;
          unit?: string;
          value?: number;
          verified_on?: string | null;
        };
        Relationships: [];
      };
      response_policies: {
        Row: {
          category: string;
          company_id: string;
          mode: Database["public"]["Enums"]["response_mode"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          company_id: string;
          mode?: Database["public"]["Enums"]["response_mode"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          category?: string;
          company_id?: string;
          mode?: Database["public"]["Enums"]["response_mode"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "response_policies_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "response_policies_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      response_settings: {
        Row: {
          company_id: string;
          disclosure_on_approved: boolean;
          disclosure_text: string;
          inbox_daily_cap: number;
          policy_reviewed_at: string | null;
          policy_reviewed_by: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          disclosure_on_approved?: boolean;
          disclosure_text?: string;
          inbox_daily_cap?: number;
          policy_reviewed_at?: string | null;
          policy_reviewed_by?: string | null;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          disclosure_on_approved?: boolean;
          disclosure_text?: string;
          inbox_daily_cap?: number;
          policy_reviewed_at?: string | null;
          policy_reviewed_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "response_settings_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "response_settings_policy_reviewed_by_fkey";
            columns: ["policy_reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      round_scenarios: {
        Row: {
          company_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          inputs: NonNullable<Json>;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          inputs: NonNullable<Json>;
          name: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          inputs?: NonNullable<Json>;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "round_scenarios_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "round_scenarios_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      routines: {
        Row: {
          cadence: Database["public"]["Enums"]["routine_cadence"];
          company_id: string;
          created_at: string;
          credits: number;
          enabled: boolean;
          id: string;
          job_type: string;
          last_run_at: string | null;
          run_at: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cadence: Database["public"]["Enums"]["routine_cadence"];
          company_id: string;
          created_at?: string;
          credits: number;
          enabled?: boolean;
          id?: string;
          job_type?: string;
          last_run_at?: string | null;
          run_at?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          cadence?: Database["public"]["Enums"]["routine_cadence"];
          company_id?: string;
          created_at?: string;
          credits?: number;
          enabled?: boolean;
          id?: string;
          job_type?: string;
          last_run_at?: string | null;
          run_at?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "routines_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "routines_job_type_fkey";
            columns: ["job_type"];
            isOneToOne: false;
            referencedRelation: "job_types";
            referencedColumns: ["job_type"];
          },
        ];
      };
      schedule_runs: {
        Row: {
          company_id: string | null;
          created_at: string;
          id: string;
          job_id: string | null;
          kind: string;
          period_key: string;
          ref_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          company_id?: string | null;
          created_at?: string;
          id?: string;
          job_id?: string | null;
          kind: string;
          period_key: string;
          ref_id?: string | null;
        };
        Update: {
          company_id?: string | null;
          created_at?: string;
          id?: string;
          job_id?: string | null;
          kind?: string;
          period_key?: string;
          ref_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "schedule_runs_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "schedule_runs_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "agent_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      share_classes: {
        Row: {
          company_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          liquidation_pref_multiple: number;
          name: string;
          nominal_value_pence: number;
          participating: boolean;
          seniority: number;
          votes_per_share: number;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          liquidation_pref_multiple?: number;
          name: string;
          nominal_value_pence?: number;
          participating?: boolean;
          seniority?: number;
          votes_per_share?: number;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          liquidation_pref_multiple?: number;
          name?: string;
          nominal_value_pence?: number;
          participating?: boolean;
          seniority?: number;
          votes_per_share?: number;
        };
        Relationships: [
          {
            foreignKeyName: "share_classes_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "share_classes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      site_versions: {
        Row: {
          company_id: string;
          id: string;
          preview_url: string | null;
          published_at: string;
          summary: string;
          version: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          id?: string;
          preview_url?: string | null;
          published_at?: string;
          summary: string;
          version: string;
        };
        Update: {
          company_id?: string;
          id?: string;
          preview_url?: string | null;
          published_at?: string;
          summary?: string;
          version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "site_versions_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      social_posts: {
        Row: {
          angle: string;
          approval_id: string | null;
          channel: Database["public"]["Enums"]["social_channel"];
          company_id: string;
          created_at: string;
          external_id: string | null;
          id: string;
          metrics: NonNullable<Json>;
          metrics_synced_at: string | null;
          provider: string | null;
          scheduled_for: string | null;
          status: Database["public"]["Enums"]["post_status"];
          text: string;
        };
        ComputedFields: never;
        Insert: {
          angle?: string;
          approval_id?: string | null;
          channel: Database["public"]["Enums"]["social_channel"];
          company_id: string;
          created_at?: string;
          external_id?: string | null;
          id?: string;
          metrics?: NonNullable<Json>;
          metrics_synced_at?: string | null;
          provider?: string | null;
          scheduled_for?: string | null;
          status?: Database["public"]["Enums"]["post_status"];
          text: string;
        };
        Update: {
          angle?: string;
          approval_id?: string | null;
          channel?: Database["public"]["Enums"]["social_channel"];
          company_id?: string;
          created_at?: string;
          external_id?: string | null;
          id?: string;
          metrics?: NonNullable<Json>;
          metrics_synced_at?: string | null;
          provider?: string | null;
          scheduled_for?: string | null;
          status?: Database["public"]["Enums"]["post_status"];
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_posts_approval_id_fkey";
            columns: ["approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_posts_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      spinout_consents: {
        Row: {
          company_id: string;
          created_at: string;
          decided_at: string | null;
          decided_by: string | null;
          detail: string;
          id: string;
          institution_id: string;
          matter: string;
          note: string;
          requested_by: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          detail?: string;
          id?: string;
          institution_id: string;
          matter: string;
          note?: string;
          requested_by?: string | null;
          status?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          detail?: string;
          id?: string;
          institution_id?: string;
          matter?: string;
          note?: string;
          requested_by?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "spinout_consents_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spinout_consents_decided_by_fkey";
            columns: ["decided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spinout_consents_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spinout_consents_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      spinout_terms: {
        Row: {
          anti_dilution_until_pence: number | null;
          company_id: string;
          consent_matters: string[];
          equity_pct_agreed: number | null;
          institution_id: string;
          ip_arrangement: string;
          ip_document_title: string;
          royalty_pct: number | null;
          sector: string;
          status: string;
          tto_contact: string;
          university_stakeholder_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          anti_dilution_until_pence?: number | null;
          company_id: string;
          consent_matters?: string[];
          equity_pct_agreed?: number | null;
          institution_id: string;
          ip_arrangement?: string;
          ip_document_title?: string;
          royalty_pct?: number | null;
          sector?: string;
          status?: string;
          tto_contact?: string;
          university_stakeholder_id?: string | null;
          updated_at?: string;
        };
        Update: {
          anti_dilution_until_pence?: number | null;
          company_id?: string;
          consent_matters?: string[];
          equity_pct_agreed?: number | null;
          institution_id?: string;
          ip_arrangement?: string;
          ip_document_title?: string;
          royalty_pct?: number | null;
          sector?: string;
          status?: string;
          tto_contact?: string;
          university_stakeholder_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "spinout_terms_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spinout_terms_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spinout_terms_university_stakeholder_id_fkey";
            columns: ["university_stakeholder_id"];
            isOneToOne: false;
            referencedRelation: "stakeholders";
            referencedColumns: ["id"];
          },
        ];
      };
      stage_gates: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          company_id: string;
          criteria: NonNullable<Json>;
          id: string;
          stage: Database["public"]["Enums"]["stage"];
          status: Database["public"]["Enums"]["gate_status"];
          target_date: string | null;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          company_id: string;
          criteria?: NonNullable<Json>;
          id?: string;
          stage: Database["public"]["Enums"]["stage"];
          status?: Database["public"]["Enums"]["gate_status"];
          target_date?: string | null;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          company_id?: string;
          criteria?: NonNullable<Json>;
          id?: string;
          stage?: Database["public"]["Enums"]["stage"];
          status?: Database["public"]["Enums"]["gate_status"];
          target_date?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "stage_gates_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stage_gates_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      stakeholders: {
        Row: {
          company_id: string;
          created_at: string;
          created_by: string | null;
          email: string;
          id: string;
          is_employee: boolean;
          is_founder: boolean;
          kind: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          email?: string;
          id?: string;
          is_employee?: boolean;
          is_founder?: boolean;
          kind?: string;
          name: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          email?: string;
          id?: string;
          is_employee?: boolean;
          is_founder?: boolean;
          kind?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stakeholders_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stakeholders_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      stripe_customers: {
        Row: {
          company_id: string;
          created_at: string;
          customer_id: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          customer_id: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          customer_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stripe_customers_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      stripe_events: {
        Row: {
          company_id: string | null;
          error: string | null;
          id: string;
          outcome: string | null;
          processed_at: string | null;
          received_at: string;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          company_id?: string | null;
          error?: string | null;
          id: string;
          outcome?: string | null;
          processed_at?: string | null;
          received_at?: string;
          type: string;
        };
        Update: {
          company_id?: string | null;
          error?: string | null;
          id?: string;
          outcome?: string | null;
          processed_at?: string | null;
          received_at?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stripe_events_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean;
          company_id: string;
          current_period_end: string | null;
          customer_id: string;
          plan: Database["public"]["Enums"]["company_plan"] | null;
          status: string;
          subscription_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cancel_at_period_end?: boolean;
          company_id: string;
          current_period_end?: string | null;
          customer_id: string;
          plan?: Database["public"]["Enums"]["company_plan"] | null;
          status: string;
          subscription_id: string;
          updated_at?: string;
        };
        Update: {
          cancel_at_period_end?: boolean;
          company_id?: string;
          current_period_end?: string | null;
          customer_id?: string;
          plan?: Database["public"]["Enums"]["company_plan"] | null;
          status?: string;
          subscription_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: true;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          actor: Database["public"]["Enums"]["task_actor"];
          assignee_id: string | null;
          company_id: string;
          completed_at: string | null;
          created_at: string;
          due: string | null;
          estimated_credits: number;
          id: string;
          key: boolean;
          pillar: Database["public"]["Enums"]["pillar"];
          proof: Json | null;
          source_item_id: string | null;
          stage: Database["public"]["Enums"]["stage"] | null;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          actor?: Database["public"]["Enums"]["task_actor"];
          assignee_id?: string | null;
          company_id: string;
          completed_at?: string | null;
          created_at?: string;
          due?: string | null;
          estimated_credits?: number;
          id?: string;
          key?: boolean;
          pillar: Database["public"]["Enums"]["pillar"];
          proof?: Json | null;
          source_item_id?: string | null;
          stage?: Database["public"]["Enums"]["stage"] | null;
          status?: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          actor?: Database["public"]["Enums"]["task_actor"];
          assignee_id?: string | null;
          company_id?: string;
          completed_at?: string | null;
          created_at?: string;
          due?: string | null;
          estimated_credits?: number;
          id?: string;
          key?: boolean;
          pillar?: Database["public"]["Enums"]["pillar"];
          proof?: Json | null;
          source_item_id?: string | null;
          stage?: Database["public"]["Enums"]["stage"] | null;
          status?: Database["public"]["Enums"]["task_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey";
            columns: ["assignee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_source_item_id_fkey";
            columns: ["source_item_id"];
            isOneToOne: false;
            referencedRelation: "extracted_items";
            referencedColumns: ["id"];
          },
        ];
      };
      team_invites: {
        Row: {
          company_id: string;
          created_at: string;
          email: string;
          id: string;
          invited_by: string | null;
          role: Database["public"]["Enums"]["member_role"];
          status: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          email: string;
          id?: string;
          invited_by?: string | null;
          role: Database["public"]["Enums"]["member_role"];
          status?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          email?: string;
          id?: string;
          invited_by?: string | null;
          role?: Database["public"]["Enums"]["member_role"];
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_invites_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_invites_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tracked_links: {
        Row: {
          archived: boolean;
          campaign: string;
          campaign_id: string | null;
          channel: string;
          code: string;
          company_id: string;
          content: string | null;
          created_at: string;
          created_by: string | null;
          created_by_sol: boolean;
          destination: string;
          id: string;
          label: string;
          medium: string;
          spend_gbp: number | null;
        };
        ComputedFields: never;
        Insert: {
          archived?: boolean;
          campaign?: string;
          campaign_id?: string | null;
          channel: string;
          code: string;
          company_id: string;
          content?: string | null;
          created_at?: string;
          created_by?: string | null;
          created_by_sol?: boolean;
          destination: string;
          id?: string;
          label: string;
          medium?: string;
          spend_gbp?: number | null;
        };
        Update: {
          archived?: boolean;
          campaign?: string;
          campaign_id?: string | null;
          channel?: string;
          code?: string;
          company_id?: string;
          content?: string | null;
          created_at?: string;
          created_by?: string | null;
          created_by_sol?: boolean;
          destination?: string;
          id?: string;
          label?: string;
          medium?: string;
          spend_gbp?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "tracked_links_campaign_id_fkey";
            columns: ["campaign_id"];
            isOneToOne: false;
            referencedRelation: "campaign_results";
            referencedColumns: ["campaign_id"];
          },
          {
            foreignKeyName: "tracked_links_campaign_id_fkey";
            columns: ["campaign_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tracked_links_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tracked_links_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      transcripts: {
        Row: {
          capture_id: string;
          company_id: string;
          created_at: string;
          provider: string;
          segments: NonNullable<Json>;
          text: string;
        };
        ComputedFields: never;
        Insert: {
          capture_id: string;
          company_id: string;
          created_at?: string;
          provider: string;
          segments?: NonNullable<Json>;
          text: string;
        };
        Update: {
          capture_id?: string;
          company_id?: string;
          created_at?: string;
          provider?: string;
          segments?: NonNullable<Json>;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transcripts_capture_id_fkey";
            columns: ["capture_id"];
            isOneToOne: true;
            referencedRelation: "captures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transcripts_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      user_preferences: {
        Row: {
          ad_threshold: number;
          explanation: string;
          outreach_threshold: number;
          publishing: boolean;
          signup_drop: number;
          slack: boolean;
          theme: string;
          updated_at: string;
          user_id: string;
          whatsapp: boolean;
        };
        ComputedFields: never;
        Insert: {
          ad_threshold?: number;
          explanation?: string;
          outreach_threshold?: number;
          publishing?: boolean;
          signup_drop?: number;
          slack?: boolean;
          theme?: string;
          updated_at?: string;
          user_id?: string;
          whatsapp?: boolean;
        };
        Update: {
          ad_threshold?: number;
          explanation?: string;
          outreach_threshold?: number;
          publishing?: boolean;
          signup_drop?: number;
          slack?: boolean;
          theme?: string;
          updated_at?: string;
          user_id?: string;
          whatsapp?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      voice_edit_events: {
        Row: {
          approval_id: string | null;
          channel: string;
          company_id: string;
          created_at: string;
          edited_by: string | null;
          final: string;
          id: string;
          original: string;
          used_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          approval_id?: string | null;
          channel: string;
          company_id: string;
          created_at?: string;
          edited_by?: string | null;
          final: string;
          id?: string;
          original: string;
          used_at?: string | null;
        };
        Update: {
          approval_id?: string | null;
          channel?: string;
          company_id?: string;
          created_at?: string;
          edited_by?: string | null;
          final?: string;
          id?: string;
          original?: string;
          used_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "voice_edit_events_approval_id_fkey";
            columns: ["approval_id"];
            isOneToOne: false;
            referencedRelation: "approvals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "voice_edit_events_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "voice_edit_events_edited_by_fkey";
            columns: ["edited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      voice_examples: {
        Row: {
          added_by: string | null;
          body: string;
          channel: string;
          company_id: string;
          created_at: string;
          id: string;
          situation: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          body: string;
          channel?: string;
          company_id: string;
          created_at?: string;
          id?: string;
          situation: string;
        };
        Update: {
          added_by?: string | null;
          body?: string;
          channel?: string;
          company_id?: string;
          created_at?: string;
          id?: string;
          situation?: string;
        };
        Relationships: [
          {
            foreignKeyName: "voice_examples_added_by_fkey";
            columns: ["added_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "voice_examples_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      voice_profiles: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          avoid_phrases: string[];
          changes: string | null;
          channel_variants: NonNullable<Json>;
          company_id: string;
          created_at: string;
          created_by: string | null;
          emoji: string;
          id: string;
          reading_level: string;
          run_id: string | null;
          sign_off: string | null;
          source: string;
          spelling: string;
          status: Database["public"]["Enums"]["voice_status"];
          summary: string;
          tone_rules: NonNullable<Json>;
          traits: string[];
          use_phrases: string[];
          version: number;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          avoid_phrases?: string[];
          changes?: string | null;
          channel_variants?: NonNullable<Json>;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          emoji?: string;
          id?: string;
          reading_level?: string;
          run_id?: string | null;
          sign_off?: string | null;
          source: string;
          spelling?: string;
          status?: Database["public"]["Enums"]["voice_status"];
          summary?: string;
          tone_rules?: NonNullable<Json>;
          traits?: string[];
          use_phrases?: string[];
          version: number;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          avoid_phrases?: string[];
          changes?: string | null;
          channel_variants?: NonNullable<Json>;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          emoji?: string;
          id?: string;
          reading_level?: string;
          run_id?: string | null;
          sign_off?: string | null;
          source?: string;
          spelling?: string;
          status?: Database["public"]["Enums"]["voice_status"];
          summary?: string;
          tone_rules?: NonNullable<Json>;
          traits?: string[];
          use_phrases?: string[];
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "voice_profiles_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "voice_profiles_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "voice_profiles_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "voice_profiles_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "agent_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      voice_sources: {
        Row: {
          added_by: string | null;
          company_id: string;
          content: string;
          created_at: string;
          id: string;
          kind: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          company_id: string;
          content: string;
          created_at?: string;
          id?: string;
          kind: string;
        };
        Update: {
          added_by?: string | null;
          company_id?: string;
          content?: string;
          created_at?: string;
          id?: string;
          kind?: string;
        };
        Relationships: [
          {
            foreignKeyName: "voice_sources_added_by_fkey";
            columns: ["added_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "voice_sources_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      campaign_results: {
        Row: {
          campaign_id: string;
          clicks: number | null;
          company_id: string;
          customers: number | null;
          leads: number | null;
          metric: string;
          target: number;
        };
        ComputedFields: never;
        Insert: {
          campaign_id?: string | null;
          clicks?: never;
          company_id?: string | null;
          customers?: never;
          leads?: never;
          metric?: string | null;
          target?: number | null;
        };
        Update: {
          campaign_id?: string | null;
          clicks?: never;
          company_id?: string | null;
          customers?: never;
          leads?: never;
          metric?: string | null;
          target?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "campaigns_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      company_credit_balance: {
        Row: {
          balance: number | null;
          cohort_balance: number | null;
          company_id: string;
          held: number | null;
          plan_balance: number | null;
          studio_balance: number | null;
          topup_balance: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "credit_ledger_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      current_consents: {
        Row: {
          channel: string;
          company_id: string;
          contact_id: string;
          created_at: string;
          id: string;
          lawful_basis: string | null;
          purpose: string;
          source: string;
          status: string;
          wording: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "consents_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "consents_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
        ];
      };
      link_stats: {
        Row: {
          clicks: number | null;
          clicks_7d: number | null;
          company_id: string;
          leads: number | null;
          link_id: string;
        };
        ComputedFields: never;
        Insert: {
          clicks?: never;
          clicks_7d?: never;
          company_id?: string | null;
          leads?: never;
          link_id?: string | null;
        };
        Update: {
          clicks?: never;
          clicks_7d?: never;
          company_id?: string | null;
          leads?: never;
          link_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "tracked_links_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      accept_all_items: { Args: { p_capture: string }; Returns: number };
      accept_invites: { Args: Record<PropertyKey, never>; Returns: number };
      add_equity_draft: {
        Args: {
          p_class: string;
          p_company: string;
          p_date: string;
          p_from: string | null;
          p_kind: string;
          p_note?: string;
          p_on_incorporation?: boolean;
          p_price_pence?: number | null;
          p_quantity: number;
          p_tax_relief?: string;
          p_to: string | null;
        };
        Returns: string;
      };
      add_institution_member: {
        Args: { p_email: string; p_institution: string; p_role: string };
        Returns: undefined;
      };
      add_instrument: {
        Args: {
          p_class?: string | null;
          p_company: string;
          p_discount_pct?: number;
          p_holder: string;
          p_interest_pct?: number;
          p_issue_date: string;
          p_kind: string;
          p_longstop_date?: string | null;
          p_note?: string;
          p_principal_pence: number;
          p_valuation_cap_pence?: number | null;
          p_warrant_price_pence?: number | null;
          p_warrant_shares?: number | null;
        };
        Returns: string;
      };
      add_mock_phone_number: { Args: { p_company: string }; Returns: string };
      adopt_voice_profile: {
        Args: { p_approved_by: string; p_profile: string };
        Returns: undefined;
      };
      agent_for_approval: { Args: { p_approval: string }; Returns: string };
      agent_for_job: {
        Args: { p_company: string; p_job_type: string; p_payload?: Json };
        Returns: string;
      };
      append_run_step: { Args: { p_run: string; p_step: Json }; Returns: undefined };
      apply_billing_event: {
        Args: { p_actions: Json; p_event_id: string; p_type: string };
        Returns: string;
      };
      approve_gate: { Args: { p_gate: string }; Returns: Database["public"]["Enums"]["stage"] };
      ask_why: { Args: { p_approval: string }; Returns: undefined };
      attribution: {
        Args: { p_company: string; p_since?: string };
        Returns: {
          campaign: string;
          channel: string;
          clicks: number;
          cost_per_lead_credits: number;
          cost_per_lead_gbp: number;
          customers: number;
          leads: number;
          spend_gbp: number;
        }[];
      };
      begin_chat_turn: { Args: { p_company: string; p_content: string }; Returns: string };
      bot_feedback_request: {
        Args: { p_company: string; p_contact: string; p_origin: string };
        Returns: string;
      };
      call_routing: { Args: { p_to: string }; Returns: Json };
      cancel_campaign: { Args: { p_campaign: string }; Returns: undefined };
      cap_table_as_at: {
        Args: { p_company: string; p_date?: string };
        Returns: { share_class_id: string; shares: number; stakeholder_id: string }[];
      };
      capture_estimate: { Args: { p_duration_seconds?: number }; Returns: number };
      check_claims: { Args: { p_company: string; p_text: string }; Returns: Json };
      claim_agent_job: {
        Args: { p_job_types?: string[]; p_worker: string };
        Returns: {
          attempts: number;
          company_id: string;
          created_at: string;
          created_by: string | null;
          estimated_credits: number;
          finished_at: string | null;
          heartbeat_at: string | null;
          id: string;
          job_type: string;
          last_error: string | null;
          locked_by: string | null;
          max_attempts: number;
          payload: NonNullable<Json>;
          run_id: string | null;
          scheduled_for: string;
          started_at: string | null;
          status: Database["public"]["Enums"]["job_status"];
          task_id: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "agent_jobs";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      claim_approval_execution: {
        Args: { p_worker: string };
        Returns: {
          action_type: Database["public"]["Enums"]["approval_action"];
          company_id: string;
          created_at: string;
          decided_at: string | null;
          decided_by: string | null;
          decision_note: string | null;
          estimated_credits: number;
          executed_at: string | null;
          execution_attempts: number;
          execution_error: string | null;
          execution_result: Json | null;
          execution_run_id: string | null;
          execution_status: Database["public"]["Enums"]["execution_status"];
          id: string;
          original_payload: Json | null;
          payload: NonNullable<Json>;
          requested_by: string | null;
          run_id: string | null;
          status: Database["public"]["Enums"]["approval_status"];
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "approvals";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      claim_schedule: {
        Args: { p_company: string; p_kind: string; p_period: string; p_ref: string };
        Returns: boolean;
      };
      close_inbox_item: { Args: { p_item: string; p_status?: string }; Returns: undefined };
      close_network_request: { Args: { p_request: string }; Returns: undefined };
      complete_commitment: {
        Args: { p_commitment: string; p_status?: string };
        Returns: undefined;
      };
      complete_task: { Args: { p_task: string }; Returns: undefined };
      connect_mock_calendar: { Args: { p_company: string }; Returns: string };
      connect_network: { Args: { p_company: string; p_fields: string[] }; Returns: undefined };
      convert_instrument: {
        Args: { p_class: string | null; p_date: string; p_instrument: string; p_quantity: number };
        Returns: string;
      };
      cost_reconciliation: {
        Args: { p_from: string; p_to: string };
        Returns: {
          actual_usd: number;
          day: string;
          difference_pct: number;
          difference_usd: number;
          estimated_usd: number;
          model: string;
          runs: number;
        }[];
      };
      create_institution: {
        Args: { p_kind?: string; p_name: string; p_tto_email?: string };
        Returns: string;
      };
      create_option_scheme: {
        Args: {
          p_class: string;
          p_company: string;
          p_kind: string;
          p_name: string;
          p_pool_size: number;
        };
        Returns: string;
      };
      create_share_class: {
        Args: {
          p_company: string;
          p_name: string;
          p_nominal_pence?: number;
          p_participating?: boolean;
          p_pref_multiple?: number;
          p_seniority?: number;
          p_votes?: number;
        };
        Returns: string;
      };
      crew_stats: {
        Args: { p_company: string };
        Returns: {
          activity: string;
          agent_id: string;
          credits_month: number;
          last_run_at: string;
          outcome_month: number;
          outcome_total: number;
          waiting: number;
        }[];
      };
      create_bot: { Args: { p_company: string; p_template: string }; Returns: string };
      create_capture: {
        Args: {
          p_audio_path?: string;
          p_company: string;
          p_consent: string;
          p_duration_seconds?: number;
          p_participants?: string[];
          p_source: string;
          p_text?: string;
          p_title?: string;
        };
        Returns: string;
      };
      create_company: {
        Args: {
          p_cohort_code?: string;
          p_customer_type: Database["public"]["Enums"]["customer_type"];
          p_description: string;
          p_entry_path?: Database["public"]["Enums"]["entry_path"];
          p_existing_website_url?: string;
          p_goal_90d?: string;
          p_google_business_url?: string;
          p_name: string;
          p_sector?: Database["public"]["Enums"]["sector_pack"];
          p_social_handles?: Json;
          p_starting_stage?: string;
          p_target_customer?: string;
        };
        Returns: string;
      };
      create_notetaker_capture: {
        Args: { p_duration_seconds: number; p_event: string; p_segments?: Json; p_text: string };
        Returns: string;
      };
      create_tracked_link: {
        Args: {
          p_campaign?: string;
          p_channel: string;
          p_company: string;
          p_content?: string;
          p_destination: string;
          p_label: string;
          p_medium?: string;
          p_spend_gbp?: number;
        };
        Returns: {
          archived: boolean;
          campaign: string;
          campaign_id: string | null;
          channel: string;
          code: string;
          company_id: string;
          content: string | null;
          created_at: string;
          created_by: string | null;
          created_by_sol: boolean;
          destination: string;
          id: string;
          label: string;
          medium: string;
          spend_gbp: number | null;
        };
        SetofOptions: {
          from: "*";
          to: "tracked_links";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      credit_summary: { Args: { p_company: string }; Returns: Json };
      credits_for_usd: { Args: { p_cost_usd: number }; Returns: number };
      decide_approval: {
        Args: {
          p_approval: string;
          p_decision: Database["public"]["Enums"]["approval_status"];
          p_note?: string;
        };
        Returns: Database["public"]["Enums"]["approval_status"];
      };
      decide_extracted_item: {
        Args: { p_changes?: Json; p_decision: string; p_file_sensitive?: boolean; p_item: string };
        Returns: Json;
      };
      decide_spinout_consent: {
        Args: { p_consent: string; p_decision: string; p_note?: string };
        Returns: undefined;
      };
      delete_bot: { Args: { p_bot: string }; Returns: undefined };
      delete_equity_draft: { Args: { p_event: string }; Returns: undefined };
      delete_founder_vesting: { Args: { p_stakeholder: string }; Returns: undefined };
      delete_network_request: { Args: { p_request: string }; Returns: undefined };
      delete_round_scenario: { Args: { p_scenario: string }; Returns: undefined };
      disconnect_calendar: { Args: { p_connection: string }; Returns: undefined };
      disconnect_network: { Args: { p_company: string }; Returns: number };
      draft_outreach: {
        Args: { p_body: string; p_company: string; p_subject: string; p_to: string };
        Returns: string;
      };
      edit_approval: { Args: { p_approval: string; p_changes: Json }; Returns: Json };
      end_instrument: { Args: { p_instrument: string; p_status: string }; Returns: undefined };
      enqueue_job: {
        Args: {
          p_company: string;
          p_estimated_credits?: number;
          p_job_type: string;
          p_payload?: Json;
          p_task?: string;
        };
        Returns: string;
      };
      equity_readiness: {
        Args: { p_company: string };
        Returns: { detail: string; key: string; ok: boolean; title: string }[];
      };
      exercise_options: {
        Args: { p_date: string; p_grant: string; p_quantity: number };
        Returns: string;
      };
      expire_credits: { Args: { p_at?: string }; Returns: number };
      fail_billing_event: {
        Args: { p_error: string; p_event_id: string; p_type: string };
        Returns: undefined;
      };
      follow_link: {
        Args: { p_code: string; p_country?: string; p_device?: string; p_referrer?: string };
        Returns: string;
      };
      get_feedback_request: { Args: { p_token: string }; Returns: Json };
      get_form: { Args: { p_form: string }; Returns: Json };
      get_hub: { Args: { p_slug: string }; Returns: Json };
      get_public_progress: { Args: { p_slug: string }; Returns: Json };
      grant_credits: {
        Args: {
          p_amount: number;
          p_bucket: Database["public"]["Enums"]["credit_bucket"];
          p_cohort?: string;
          p_company: string;
          p_expires_at?: string;
          p_idempotency_key?: string;
          p_note: string;
        };
        Returns: string;
      };
      grant_options: {
        Args: {
          p_acceleration?: string;
          p_cliff_months?: number;
          p_exercise_price_pence: number;
          p_grant_date: string;
          p_holder: string;
          p_note?: string;
          p_quantity: number;
          p_scheme: string;
          p_total_months?: number;
          p_vest_every_months?: number;
          p_vesting_start?: string | null;
        };
        Returns: string;
      };
      heartbeat_agent_job: { Args: { p_job: string; p_worker: string }; Returns: boolean };
      import_cap_table: { Args: { p_company: string; p_rows: Json }; Returns: number };
      import_contacts: { Args: { p_company: string; p_rows: Json }; Returns: number };
      import_contacts_checked: {
        Args: { p_company: string; p_rows: Json; p_soft_opt_in_confirmed?: boolean };
        Returns: Json;
      };
      institution_portfolio: {
        Args: { p_institution: string };
        Returns: {
          cohort: string | null;
          company_id: string;
          entry_path: string;
          last_activity: string | null;
          name: string;
          pending_consents: number;
          raised_gbp: number | null;
          spinout: boolean;
          stage: string;
          team_size: number;
        }[];
      };
      join_cohort: { Args: { p_code: string; p_company: string }; Returns: string };
      lapse_options: {
        Args: { p_date: string; p_grant: string; p_quantity: number; p_reason: string };
        Returns: undefined;
      };
      mark_emi_notified: { Args: { p_date: string; p_grant: string }; Returns: undefined };
      minutes_estimate: { Args: { p_duration_seconds: number; p_source: string }; Returns: number };
      minutes_left_today: { Args: { p_company: string }; Returns: number };
      network_outbox: {
        Args: { p_limit?: number };
        Returns: { action: string; company_id: string; payload: Json; request_id: string }[];
      };
      pause_ad: { Args: { p_ad: string }; Returns: undefined };
      post_chat_message: { Args: { p_company: string; p_content: string }; Returns: string };
      process_inbox_item: { Args: { p_item: string }; Returns: string };
      propose_ad_launch: {
        Args: { p_asset: string; p_daily_budget: number; p_platform: string };
        Returns: string;
      };
      propose_voice_profile: {
        Args: { p_company: string; p_profile: Json; p_run: string; p_source: string };
        Returns: string;
      };
      queue_due_feedback: { Args: { p_origin: string }; Returns: number };
      reap_stale_runs: { Args: { p_stale?: string }; Returns: number };
      receive_inbound_email: {
        Args: {
          p_body: string;
          p_company: string;
          p_from_address: string;
          p_from_name: string;
          p_message_id: string;
          p_subject: string;
        };
        Returns: string;
      };
      receive_listening_item: {
        Args: {
          p_author: string;
          p_company: string;
          p_created_at?: string;
          p_external_id: string;
          p_kind: string;
          p_parent?: string;
          p_platform: string;
          p_rating?: number;
          p_text: string;
          p_url?: string;
        };
        Returns: string;
      };
      record_ad_spend: {
        Args: {
          p_ad: string;
          p_clicks?: number;
          p_day: string;
          p_impressions?: number;
          p_spend: number;
        };
        Returns: boolean;
      };
      record_call: {
        Args: {
          p_duration_seconds?: number;
          p_external_id: string;
          p_from: string;
          p_recorded?: boolean;
          p_recording_url?: string;
          p_status: string;
          p_to: string;
        };
        Returns: string;
      };
      record_consent: {
        Args: {
          p_basis?: string;
          p_contact: string;
          p_purpose: string;
          p_status: string;
          p_wording?: string;
        };
        Returns: undefined;
      };
      record_equity_events: { Args: { p_company: string; p_events: string[] }; Returns: number };
      record_network_sync: {
        Args: { p_external_ref?: string | null; p_request: string; p_status: string };
        Returns: undefined;
      };
      refund_run: { Args: { p_reason?: string; p_run: string }; Returns: number };
      release_hold: { Args: { p_note?: string; p_run: string }; Returns: number };
      report_client_error: {
        Args: { p_company?: string; p_context?: Json; p_message: string };
        Returns: undefined;
      };
      request_ad_budget: {
        Args: { p_company: string; p_daily_budget: number; p_hard_cap: number };
        Returns: string;
      };
      request_feedback: { Args: { p_contact: string; p_origin: string }; Returns: string };
      request_spinout_consent: {
        Args: { p_company: string; p_detail: string; p_matter: string };
        Returns: string;
      };
      reserve_credits: {
        Args: { p_amount: number; p_company: string; p_note?: string; p_run: string };
        Returns: number;
      };
      resize_option_pool: { Args: { p_pool_size: number; p_scheme: string }; Returns: undefined };
      reverse_equity_event: { Args: { p_event: string; p_reason: string }; Returns: string };
      save_equity_document: {
        Args: { p_company: string; p_content: string; p_title: string };
        Returns: number;
      };
      save_extraction: {
        Args: { p_capture: string; p_items: Json; p_run: string };
        Returns: number;
      };
      save_form: { Args: { p_form: string; p_patch: Json }; Returns: undefined };
      save_founder_vesting: {
        Args: {
          p_cliff_months?: number;
          p_company: string;
          p_leaver_terms?: string;
          p_note?: string;
          p_shares: number;
          p_stakeholder: string;
          p_total_months?: number;
          p_vesting_start: string;
        };
        Returns: undefined;
      };
      save_hub_page: { Args: { p_company: string; p_patch: Json }; Returns: undefined };
      save_network_request: {
        Args: {
          p_academic_credit: boolean;
          p_closes_on: string | null;
          p_commitment: string;
          p_company: string;
          p_description: string;
          p_id: string | null;
          p_kind: string;
          p_pay: string;
          p_pillar: string | null;
          p_skills: string[];
          p_title: string;
        };
        Returns: string;
      };
      save_round_scenario: {
        Args: { p_company: string; p_inputs: Json; p_name: string };
        Returns: string;
      };
      save_spinout_terms: {
        Args: {
          p_anti_dilution_until_pence: number | null;
          p_company: string;
          p_consent_matters: string[];
          p_equity_pct_agreed: number | null;
          p_institution: string;
          p_ip_arrangement: string;
          p_ip_document_title: string;
          p_royalty_pct: number | null;
          p_sector: string;
          p_status: string;
          p_tto_contact: string;
          p_university_stakeholder: string | null;
        };
        Returns: undefined;
      };
      save_stakeholder: {
        Args: {
          p_company: string;
          p_email?: string;
          p_id: string | null;
          p_is_employee?: boolean;
          p_is_founder?: boolean;
          p_kind: string;
          p_name: string;
        };
        Returns: string;
      };
      save_transcript: {
        Args: { p_capture: string; p_provider: string; p_segments: Json; p_text: string };
        Returns: undefined;
      };
      save_voice_profile: { Args: { p_company: string; p_profile: Json }; Returns: string };
      set_idea_status: { Args: { p_idea: string; p_status: string }; Returns: undefined };
      set_institution_sharing: {
        Args: { p_company: string; p_institution: string; p_share_raised: boolean };
        Returns: undefined;
      };
      set_integration: {
        Args: { p_company: string; p_config?: Json; p_enabled: boolean; p_provider: string };
        Returns: undefined;
      };
      set_lead_status: { Args: { p_lead: string; p_status: string }; Returns: undefined };
      set_meeting_recording: {
        Args: { p_event: string; p_record: boolean; p_series?: boolean };
        Returns: undefined;
      };
      set_response_policy: {
        Args: {
          p_category: string;
          p_company: string;
          p_mode: Database["public"]["Enums"]["response_mode"];
        };
        Returns: undefined;
      };
      settle_run: { Args: { p_cost_usd: number; p_note?: string; p_run: string }; Returns: number };
      settle_run_credits: {
        Args: { p_credits: number; p_note?: string; p_run: string };
        Returns: number;
      };
      share_extracted_item: { Args: { p_item: string; p_shared: boolean }; Returns: undefined };
      spinout_cap_summary: {
        Args: { p_company: string };
        Returns: {
          anti_dilution_active: boolean;
          equity_pct_agreed: number | null;
          founders_pct: number | null;
          issued: number;
          others_pct: number | null;
          raised_gbp: number;
          university_pct: number | null;
          university_shares: number;
        }[];
      };
      start_auto_mode: {
        Args: { p_cap_credits: number; p_company: string; p_hours: number };
        Returns: string;
      };
      stop_auto_mode: { Args: { p_company: string }; Returns: undefined };
      submit_feedback: {
        Args: { p_comment?: string; p_rating: number; p_token: string };
        Returns: boolean;
      };
      submit_lead: {
        Args: {
          p_email: string;
          p_form: string;
          p_link_code?: string;
          p_marketing?: boolean;
          p_message?: string;
          p_name: string;
          p_page?: string;
          p_phone?: string;
          p_trap?: string;
        };
        Returns: boolean;
      };
      submit_network_request: { Args: { p_request: string }; Returns: undefined };
      unsubscribe_contact: { Args: { p_contact: string }; Returns: boolean };
      update_ads_monthly_cap: { Args: { p_cap: number; p_company: string }; Returns: undefined };
      update_agent_settings: {
        Args: { p_agent: string; p_changes: Json };
        Returns: undefined;
      };
      update_automation: {
        Args: {
          p_company: string;
          p_nightly_cap?: number;
          p_nightly_enabled?: boolean;
          p_voice_review?: boolean;
        };
        Returns: undefined;
      };
      update_bot: {
        Args: {
          p_approval_level?: string;
          p_bot: string;
          p_cap_credits_week?: number;
          p_enabled?: boolean;
          p_steps?: Json;
        };
        Returns: undefined;
      };
      update_capture_settings: {
        Args: { p_auto_accept?: boolean; p_company: string; p_keep_audio_days?: number };
        Returns: undefined;
      };
      update_listening_settings: {
        Args: {
          p_company: string;
          p_feedback_delay_days?: number;
          p_feedback_requests?: boolean;
          p_reviews?: boolean;
          p_social_comments?: boolean;
        };
        Returns: undefined;
      };
      update_minutes_cap: { Args: { p_cap: number; p_company: string }; Returns: undefined };
      update_phone_settings: {
        Args: { p_company: string; p_forward_to?: string; p_recording_notice?: string };
        Returns: undefined;
      };
      update_response_settings: {
        Args: {
          p_company: string;
          p_disclosure_on_approved?: boolean;
          p_disclosure_text?: string;
          p_inbox_daily_cap?: number;
          p_mark_reviewed?: boolean;
        };
        Returns: undefined;
      };
      update_tax_relief: {
        Args: {
          p_advance_assurance: string;
          p_applied_on?: string | null;
          p_company: string;
          p_decided_on?: string | null;
          p_knowledge_intensive?: boolean;
          p_reference?: string;
          p_scheme: string;
          p_trade_started_on?: string | null;
        };
        Returns: undefined;
      };
      update_tracked_link: {
        Args: { p_archived?: boolean; p_label?: string; p_link: string; p_spend_gbp?: number };
        Returns: undefined;
      };
      usd_for_credits: { Args: { p_credits: number }; Returns: number };
    };
    Enums: {
      agent_status: "active" | "standing_by" | "paused" | "locked";
      approval_action:
        | "publish_post"
        | "send_email"
        | "ad_spend"
        | "file_document"
        | "publish_site"
        | "update_voice"
        | "update_memory"
        | "approve_campaign"
        | "reply_public"
        | "launch_ad";
      approval_status: "pending" | "approved" | "declined";
      assumption_status: "untested" | "testing" | "validated" | "invalidated";
      chat_sender: "founder" | "sol";
      company_plan: "starter" | "founder" | "growth";
      compliance_status: "done" | "in_progress" | "upcoming" | "overdue";
      contact_kind: "customer" | "lead";
      credit_bucket: "plan" | "cohort" | "topup" | "studio";
      crew_pillar: "hq" | "build" | "grow" | "customers" | "run" | "legal" | "raise" | "meta";
      customer_type: "B2B" | "B2C";
      email_direction: "received" | "sent" | "draft";
      email_mode: "support" | "outreach";
      entry_path: "start_up" | "keep_going";
      evidence_type: "assumption" | "interview" | "waitlist" | "preorder";
      execution_status: "not_started" | "queued" | "executing" | "done" | "blocked" | "failed";
      gate_status: "locked" | "in_progress" | "ready" | "approved" | "imported";
      investor_stage:
        "researching" | "contacted" | "meeting" | "diligence" | "committed" | "passed";
      job_status: "queued" | "running" | "done" | "failed";
      ledger_entry_type: "grant" | "topup" | "hold" | "release" | "usage" | "refund" | "expiry";
      media_kind: "image" | "video";
      media_status: "generating" | "ready" | "failed";
      member_role: "founder" | "teammate" | "mentor" | "viewer";
      pillar: "build" | "grow" | "run" | "legal" | "raise";
      post_status: "draft" | "awaiting_approval" | "scheduled" | "published";
      response_mode: "auto_send" | "draft" | "escalate";
      routine_cadence: "daily" | "weekdays" | "weekly";
      run_status: "queued" | "running" | "succeeded" | "failed" | "needs_approval";
      sector_pack: "general" | "legal" | "finance" | "health" | "education";
      social_channel: "Instagram" | "TikTok" | "LinkedIn" | "X";
      stage: "idea" | "evidence" | "build" | "launch" | "grow";
      task_actor: "sol" | "founder" | "mentor" | "teammate";
      task_status: "todo" | "doing" | "done";
      voice_status: "proposed" | "approved" | "declined" | "superseded";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      agent_status: ["active", "standing_by", "paused", "locked"],
      approval_action: [
        "publish_post",
        "send_email",
        "ad_spend",
        "file_document",
        "publish_site",
        "update_voice",
        "update_memory",
        "approve_campaign",
        "reply_public",
        "launch_ad",
      ],
      approval_status: ["pending", "approved", "declined"],
      assumption_status: ["untested", "testing", "validated", "invalidated"],
      chat_sender: ["founder", "sol"],
      company_plan: ["starter", "founder", "growth"],
      compliance_status: ["done", "in_progress", "upcoming", "overdue"],
      contact_kind: ["customer", "lead"],
      credit_bucket: ["plan", "cohort", "topup", "studio"],
      crew_pillar: ["hq", "build", "grow", "customers", "run", "legal", "raise", "meta"],
      customer_type: ["B2B", "B2C"],
      email_direction: ["received", "sent", "draft"],
      email_mode: ["support", "outreach"],
      entry_path: ["start_up", "keep_going"],
      evidence_type: ["assumption", "interview", "waitlist", "preorder"],
      execution_status: ["not_started", "queued", "executing", "done", "blocked", "failed"],
      gate_status: ["locked", "in_progress", "ready", "approved", "imported"],
      investor_stage: ["researching", "contacted", "meeting", "diligence", "committed", "passed"],
      job_status: ["queued", "running", "done", "failed"],
      ledger_entry_type: ["grant", "topup", "hold", "release", "usage", "refund", "expiry"],
      media_kind: ["image", "video"],
      media_status: ["generating", "ready", "failed"],
      member_role: ["founder", "teammate", "mentor", "viewer"],
      pillar: ["build", "grow", "run", "legal", "raise"],
      post_status: ["draft", "awaiting_approval", "scheduled", "published"],
      response_mode: ["auto_send", "draft", "escalate"],
      routine_cadence: ["daily", "weekdays", "weekly"],
      run_status: ["queued", "running", "succeeded", "failed", "needs_approval"],
      sector_pack: ["general", "legal", "finance", "health", "education"],
      social_channel: ["Instagram", "TikTok", "LinkedIn", "X"],
      stage: ["idea", "evidence", "build", "launch", "grow"],
      task_actor: ["sol", "founder", "mentor", "teammate"],
      task_status: ["todo", "doing", "done"],
      voice_status: ["proposed", "approved", "declined", "superseded"],
    },
  },
} as const;
