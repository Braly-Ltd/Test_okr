export interface User {
  id: number;
  email: string;
  name: string;
  role: 'leadership' | 'team_lead' | 'employee' | 'people_ops';
  team_id: number | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Team {
  id: number;
  name: string;
  lead_id: number | null;
  lead: User | null;
  members?: User[];
  created_at: string;
}

export interface Cycle {
  id: number;
  name: string;
  year: number;
  quarter: number;
  start_date: string;
  end_date: string;
  status: 'planning' | 'active' | 'closed';
  created_at: string;
}

export interface CheckIn {
  id: number;
  key_result_id: number;
  user_id: number;
  value: number;
  note: string | null;
  created_at: string;
  user?: User;
}

export interface KeyResult {
  id: number;
  objective_id: number;
  title: string;
  unit: string;
  start_value: number;
  target_value: number;
  current_value: number;
  progress: number;
  created_at: string;
  check_ins: CheckIn[];
}

export interface Objective {
  id: number;
  title: string;
  description: string | null;
  level: 'company' | 'team' | 'individual';
  owner_id: number;
  team_id: number | null;
  cycle_id: number;
  parent_objective_id: number | null;
  progress: number;
  status: 'draft' | 'active' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
  owner?: User;
  key_results: KeyResult[];
}

export interface DashboardStats {
  total_objectives: number;
  avg_progress: number;
  on_track: number;
  at_risk: number;
  behind: number;
  completed: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}
