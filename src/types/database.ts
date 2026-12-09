export type OrganizationCategory = 'diagnostic_centre';
export type MemberRole = 'org_admin' | 'counter_staff';
export type ServiceType =
  | 'blood_test'
  | 'xray'
  | 'ultrasound'
  | 'ecg'
  | 'pathology'
  | 'mri_ct'
  | 'general_diagnostics';
export type QueueMode = 'walk_in' | 'fixed_appointment';
export type CounterStatus = 'online' | 'standby' | 'offline';
export type QueueCongestionStatus = 'normal' | 'moderate' | 'busy' | 'paused';
export type TokenStatus =
  | 'waiting'
  | 'called'
  | 'serving'
  | 'held'
  | 'completed'
  | 'skipped'
  | 'cancelled';
export type QueueActionType =
  | 'booked'
  | 'called'
  | 'serving_started'
  | 'completed'
  | 'skipped'
  | 'held'
  | 'recalled'
  | 'cancelled'
  | 'counter_status_changed';
export type NotificationType =
  | 'booking_confirmed'
  | 'two_ahead'
  | 'token_cancelled'
  | 'token_called'
  | 'token_held'
  | 'token_skipped'
  | 'announcement';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  preferred_language: 'en' | 'bn';
  large_text_mode: boolean;
  low_data_mode: boolean;
  notifications_enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type FamilyMember = {
  id: string;
  profile_id: string;
  full_name: string;
  relationship: string;
  is_demo: boolean;
  created_at: string;
};

export type Organization = {
  id: string;
  org_code: string;
  name: string;
  slug: string;
  category: OrganizationCategory;
  address: string;
  area: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  opening_hours: Json;
  is_demo: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type OrganizationMember = {
  id: string;
  organization_id: string;
  user_id: string;
  role: MemberRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Service = {
  id: string;
  organization_id: string;
  service_type: ServiceType;
  name: string;
  description: string;
  token_prefix: string;
  avg_service_minutes: number;
  daily_capacity: number;
  queue_mode: QueueMode;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Counter = {
  id: string;
  organization_id: string;
  service_id: string;
  name: string;
  status: CounterStatus;
  current_token_id: string | null;
  created_at: string;
  updated_at: string;
};

export type CounterStaffAssignment = {
  id: string;
  organization_id: string;
  counter_id: string;
  user_id: string;
  is_active: boolean;
  assigned_by: string | null;
  assigned_at: string;
  unassigned_at: string | null;
};

export type QueueSession = {
  id: string;
  organization_id: string;
  service_id: string;
  service_date: string;
  last_sequence: number;
  is_open: boolean;
  waiting_count: number;
  held_count: number;
  active_counters_count: number;
  last_called_token_number: string | null;
  queue_status: QueueCongestionStatus;
  last_updated_at: string;
};

export type Token = {
  id: string;
  organization_id: string;
  service_id: string;
  session_id: string;
  counter_id: string | null;
  user_id: string;
  family_member_id: string | null;
  passenger_name: string;
  sequence_number: number;
  token_number: string;
  status: TokenStatus;
  idempotency_key: string | null;
  idempotency_hash: string | null;
  qr_payload: string;
  two_ahead_notified: boolean;
  booked_at: string;
  called_at: string | null;
  serving_started_at: string | null;
  held_at: string | null;
  completed_at: string | null;
  skipped_at: string | null;
  cancelled_at: string | null;
  updated_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  organization_id: string | null;
  token_id: string | null;
  type: NotificationType;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
};

export type QueueActivityLog = {
  id: string;
  organization_id: string;
  service_id: string | null;
  counter_id: string | null;
  token_id: string | null;
  actor_user_id: string;
  action: QueueActionType;
  metadata: Json;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
      family_members: {
        Row: FamilyMember;
        Insert: Partial<FamilyMember> & {
          profile_id: string;
          full_name: string;
          relationship: string;
        };
        Update: Partial<FamilyMember>;
        Relationships: [];
      };
      organizations: {
        Row: Organization;
        Insert: Partial<Organization> & {
          org_code: string;
          name: string;
          slug: string;
          address: string;
          area: string;
        };
        Update: Partial<Organization>;
        Relationships: [];
      };
      organization_members: {
        Row: OrganizationMember;
        Insert: Omit<OrganizationMember, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<OrganizationMember>;
        Relationships: [];
      };
      services: {
        Row: Service;
        Insert: Partial<Service> & {
          organization_id: string;
          service_type: ServiceType;
          name: string;
          token_prefix: string;
        };
        Update: Partial<Service>;
        Relationships: [];
      };
      counters: {
        Row: Counter;
        Insert: Partial<Counter> & {
          organization_id: string;
          service_id: string;
          name: string;
        };
        Update: Partial<Counter>;
        Relationships: [];
      };
      counter_staff_assignments: {
        Row: CounterStaffAssignment;
        Insert: Partial<CounterStaffAssignment> & {
          organization_id: string;
          counter_id: string;
          user_id: string;
        };
        Update: Partial<CounterStaffAssignment>;
        Relationships: [];
      };
      queue_sessions: {
        Row: QueueSession;
        Insert: Partial<QueueSession> & {
          organization_id: string;
          service_id: string;
        };
        Update: Partial<QueueSession>;
        Relationships: [];
      };
      tokens: {
        Row: Token;
        Insert: Partial<Token> & {
          organization_id: string;
          service_id: string;
          session_id: string;
          user_id: string;
          passenger_name: string;
          sequence_number: number;
          token_number: string;
          qr_payload: string;
        };
        Update: Partial<Token>;
        Relationships: [];
      };
      notifications: {
        Row: Notification;
        Insert: Partial<Notification> & {
          user_id: string;
          type: NotificationType;
          title: string;
          body: string;
        };
        Update: Partial<Notification>;
        Relationships: [];
      };
      queue_activity_logs: {
        Row: QueueActivityLog;
        Insert: Partial<QueueActivityLog> & {
          organization_id: string;
          actor_user_id: string;
          action: QueueActionType;
        };
        Update: Partial<QueueActivityLog>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      book_walkin_token: {
        Args: {
          p_organization_id: string;
          p_service_id: string;
          p_family_member_id?: string | null;
          p_idempotency_key?: string | null;
        };
        Returns: Token;
      };
      cancel_walkin_token: {
        Args: { p_token_id: string };
        Returns: Token;
      };
      advance_queue_action: {
        Args: {
          p_counter_id: string;
          p_action: string;
          p_target_token_id?: string | null;
        };
        Returns: Token;
      };
    };
  };
};
