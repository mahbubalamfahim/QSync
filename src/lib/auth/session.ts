import type { User } from '@supabase/supabase-js';
import { connection } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Organization, OrganizationMember, Profile } from '@/types/database';

export interface OrgMembershipWithOrg extends OrganizationMember {
  organization: Pick<Organization, 'id' | 'org_code' | 'name' | 'is_demo'> | null;
}

export interface AuthContext {
  isConfigured: boolean;
  user: User | null;
  profile: Profile | null;
  orgMemberships: OrgMembershipWithOrg[];
  emailConfirmed: boolean;
}

export async function getAuthContext(): Promise<AuthContext> {
  if (!isSupabaseConfigured()) {
    return {
      isConfigured: false,
      user: null,
      profile: null,
      orgMemberships: [],
      emailConfirmed: false,
    };
  }

  // Defer past ShellRuntime/NavigationRuntime to RenderStage.Dynamic because
  // supabase.auth.getUser() checks session expiry via Date.now() after reading cookies().
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      isConfigured: true,
      user: null,
      profile: null,
      orgMemberships: [],
      emailConfirmed: false,
    };
  }

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase
      .from('organization_members')
      .select('id, organization_id, user_id, role, is_active, created_at, updated_at')
      .eq('user_id', user.id)
      .eq('is_active', true),
  ]);

  let orgMemberships: OrgMembershipWithOrg[] = [];
  if (memberships && memberships.length > 0) {
    const orgIds = memberships.map((m) => m.organization_id);
    const { data: orgs } = await supabase
      .from('organizations')
      .select('id, org_code, name, is_demo')
      .in('id', orgIds);

    const orgMap = new Map((orgs ?? []).map((o) => [o.id, o]));
    orgMemberships = memberships.map((m) => ({
      ...m,
      organization: orgMap.get(m.organization_id) ?? null,
    }));
  }

  return {
    isConfigured: true,
    user,
    profile: profile ?? null,
    orgMemberships,
    emailConfirmed: Boolean(user.email_confirmed_at),
  };
}
