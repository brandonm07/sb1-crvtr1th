import { supabase } from './supabase';

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  mobile_phone: string;
  status: string;
  member_since: string;
  groups: string[];
  avatar: string;
  last_visit: string;
  giving_total: number;
  notes: string;
  birthday: string;
  photo_url: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  zip_code: string;
}

export interface Donation {
  id: string;
  member_id: string;
  amount: number;
  donation_date: string;
  donation_type: 'tithe' | 'offering' | 'building_fund' | 'mission' | 'boy_scouts' | 'daughters_of_antioch';
  payment_method: 'cash' | 'check' | 'credit_card' | 'debit_card' | 'ach' | 'online' | 'other';
  check_number: string;
  fund_designation: string;
  tax_deductible: boolean;
  notes: string;
  receipt_sent: boolean;
  receipt_sent_date: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DonationWithMember extends Donation {
  member?: Member;
}

export interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  attendees: number;
  type: string;
}

export interface Sermon {
  id: string;
  title: string;
  date: string;
  scripture: string;
  status: string;
  content: string;
}

export interface Task {
  id: string;
  text: string;
  priority: string;
  completed: boolean;
  category: string;
}

export interface PrayerRequest {
  id: string;
  person: string;
  request: string;
  date: string;
  answered: boolean;
}

export interface Visit {
  id: string;
  member: string;
  date: string;
  type: string;
  notes: string;
  follow_up: string;
}

export interface SermonNote {
  id: string;
  sermon_id: string | null;
  title: string;
  content: string;
  category: string;
  scripture_ref: string;
  tags: string[];
  created_at?: string;
}

export interface AIChatMessage {
  id: string;
  sermon_id: string | null;
  role: 'user' | 'assistant';
  content: string;
  context: string;
  created_at?: string;
}

export interface BibleBookmark {
  id: string;
  sermon_id: string | null;
  reference: string;
  note: string;
  highlight_color: string;
  created_at?: string;
}

export interface CareMessageTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  category: string;
  is_active: boolean;
  created_at?: string;
}

export interface CareMessageSent {
  id: string;
  member_id: string;
  template_id: string | null;
  message_type: 'email' | 'text';
  subject: string;
  body: string;
  sent_at: string;
  sent_by: string;
  member?: Member;
}

export interface DelegationTask {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'assigned' | 'completed';
  created_by: string;
  assigned_to: string;
  due_date: string | null;
  completed_at: string | null;
  created_at?: string;
}

export interface SabbathSettings {
  id: string;
  profile_id: string;
  sabbath_day: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
  auto_response_message: string;
  emergency_contact: string;
  created_at?: string;
}

export interface MeetingReport {
  id: string;
  report_type: string;
  report_date: string;
  content: Record<string, unknown>;
  generated_at: string;
  generated_by: string;
}

export const db = {
  members: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Member[];
    },
    create: async (member: Omit<Member, 'id'>) => {
      const { data, error } = await supabase
        .from('members')
        .insert([member])
        .select()
        .single();
      if (error) throw error;
      return data as Member;
    },
    update: async (id: string, updates: Partial<Member>) => {
      const { data, error } = await supabase
        .from('members')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Member;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('members')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
  },
  events: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('date', { ascending: true });
      if (error) throw error;
      return data as Event[];
    },
    create: async (event: Omit<Event, 'id'>) => {
      const { data, error } = await supabase
        .from('events')
        .insert([event])
        .select()
        .single();
      if (error) throw error;
      return data as Event;
    },
    update: async (id: string, updates: Partial<Event>) => {
      const { data, error } = await supabase
        .from('events')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Event;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
  },
  sermons: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('sermons')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw error;
      return data as Sermon[];
    },
    create: async (sermon: Omit<Sermon, 'id'>) => {
      const { data, error } = await supabase
        .from('sermons')
        .insert([sermon])
        .select()
        .single();
      if (error) throw error;
      return data as Sermon;
    },
    update: async (id: string, updates: Partial<Sermon>) => {
      const { data, error } = await supabase
        .from('sermons')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Sermon;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('sermons')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
  },
  tasks: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Task[];
    },
    create: async (task: Omit<Task, 'id'>) => {
      const { data, error } = await supabase
        .from('tasks')
        .insert([task])
        .select()
        .single();
      if (error) throw error;
      return data as Task;
    },
    update: async (id: string, updates: Partial<Task>) => {
      const { data, error } = await supabase
        .from('tasks')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Task;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
  },
  prayerRequests: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('prayer_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as PrayerRequest[];
    },
    create: async (prayer: Omit<PrayerRequest, 'id'>) => {
      const { data, error } = await supabase
        .from('prayer_requests')
        .insert([prayer])
        .select()
        .single();
      if (error) throw error;
      return data as PrayerRequest;
    },
    update: async (id: string, updates: Partial<PrayerRequest>) => {
      const { data, error } = await supabase
        .from('prayer_requests')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as PrayerRequest;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('prayer_requests')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
  },
  visits: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('visits')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw error;
      return data as Visit[];
    },
    create: async (visit: Omit<Visit, 'id'>) => {
      const { data, error } = await supabase
        .from('visits')
        .insert([visit])
        .select()
        .single();
      if (error) throw error;
      return data as Visit;
    },
    update: async (id: string, updates: Partial<Visit>) => {
      const { data, error } = await supabase
        .from('visits')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Visit;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('visits')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
  },
  sermonNotes: {
    getAll: async (sermonId?: string) => {
      let query = supabase.from('sermon_notes').select('*').order('created_at', { ascending: false });
      if (sermonId) query = query.eq('sermon_id', sermonId);
      const { data, error } = await query;
      if (error) throw error;
      return data as SermonNote[];
    },
    create: async (note: Omit<SermonNote, 'id'>) => {
      const { data, error } = await supabase
        .from('sermon_notes')
        .insert([note])
        .select()
        .single();
      if (error) throw error;
      return data as SermonNote;
    },
    update: async (id: string, updates: Partial<SermonNote>) => {
      const { data, error } = await supabase
        .from('sermon_notes')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as SermonNote;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('sermon_notes')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
  },
  aiChat: {
    getHistory: async (sermonId?: string) => {
      let query = supabase.from('ai_chat_history').select('*').order('created_at', { ascending: true });
      if (sermonId) query = query.eq('sermon_id', sermonId);
      const { data, error } = await query;
      if (error) throw error;
      return data as AIChatMessage[];
    },
    addMessage: async (message: Omit<AIChatMessage, 'id'>) => {
      const { data, error } = await supabase
        .from('ai_chat_history')
        .insert([message])
        .select()
        .single();
      if (error) throw error;
      return data as AIChatMessage;
    },
    clearHistory: async (sermonId?: string) => {
      let query = supabase.from('ai_chat_history').delete();
      if (sermonId) query = query.eq('sermon_id', sermonId);
      else query = query.neq('id', '00000000-0000-0000-0000-000000000000');
      const { error } = await query;
      if (error) throw error;
    },
  },
  bibleBookmarks: {
    getAll: async (sermonId?: string) => {
      let query = supabase.from('bible_bookmarks').select('*').order('created_at', { ascending: false });
      if (sermonId) query = query.eq('sermon_id', sermonId);
      const { data, error } = await query;
      if (error) throw error;
      return data as BibleBookmark[];
    },
    create: async (bookmark: Omit<BibleBookmark, 'id'>) => {
      const { data, error } = await supabase
        .from('bible_bookmarks')
        .insert([bookmark])
        .select()
        .single();
      if (error) throw error;
      return data as BibleBookmark;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('bible_bookmarks')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
  },
  donations: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('donations')
        .select('*, member:members(*)')
        .order('donation_date', { ascending: false });
      if (error) throw error;
      return data as DonationWithMember[];
    },
    getByMember: async (memberId: string) => {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .eq('member_id', memberId)
        .order('donation_date', { ascending: false });
      if (error) throw error;
      return data as Donation[];
    },
    getByYear: async (year: number) => {
      const startDate = `${year}-01-01`;
      const endDate = `${year}-12-31`;
      const { data, error } = await supabase
        .from('donations')
        .select('*, member:members(*)')
        .gte('donation_date', startDate)
        .lte('donation_date', endDate)
        .order('donation_date', { ascending: false });
      if (error) throw error;
      return data as DonationWithMember[];
    },
    getMemberYearSummary: async (memberId: string, year: number) => {
      const startDate = `${year}-01-01`;
      const endDate = `${year}-12-31`;
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .eq('member_id', memberId)
        .gte('donation_date', startDate)
        .lte('donation_date', endDate)
        .eq('tax_deductible', true)
        .order('donation_date', { ascending: true });
      if (error) throw error;
      return data as Donation[];
    },
    create: async (donation: Omit<Donation, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('donations')
        .insert([donation])
        .select()
        .single();
      if (error) throw error;
      return data as Donation;
    },
    update: async (id: string, updates: Partial<Donation>) => {
      const { data, error } = await supabase
        .from('donations')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Donation;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('donations')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    updateMemberGivingTotal: async (memberId: string) => {
      const { data: donations, error: fetchError } = await supabase
        .from('donations')
        .select('amount')
        .eq('member_id', memberId);
      if (fetchError) throw fetchError;
      const total = donations?.reduce((sum, d) => sum + Number(d.amount), 0) || 0;
      const { error: updateError } = await supabase
        .from('members')
        .update({ giving_total: total, updated_at: new Date().toISOString() })
        .eq('id', memberId);
      if (updateError) throw updateError;
      return total;
    },
  },
  careTemplates: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('care_message_templates')
        .select('*')
        .eq('is_active', true)
        .order('category', { ascending: true });
      if (error) throw error;
      return data as CareMessageTemplate[];
    },
    create: async (template: Omit<CareMessageTemplate, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('care_message_templates')
        .insert([template])
        .select()
        .single();
      if (error) throw error;
      return data as CareMessageTemplate;
    },
    update: async (id: string, updates: Partial<CareMessageTemplate>) => {
      const { data, error } = await supabase
        .from('care_message_templates')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as CareMessageTemplate;
    },
  },
  careMessages: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('care_messages_sent')
        .select('*, member:members(*)')
        .order('sent_at', { ascending: false });
      if (error) throw error;
      return data as CareMessageSent[];
    },
    getByMember: async (memberId: string) => {
      const { data, error } = await supabase
        .from('care_messages_sent')
        .select('*')
        .eq('member_id', memberId)
        .order('sent_at', { ascending: false });
      if (error) throw error;
      return data as CareMessageSent[];
    },
    create: async (message: Omit<CareMessageSent, 'id' | 'member'>) => {
      const { data, error } = await supabase
        .from('care_messages_sent')
        .insert([message])
        .select()
        .single();
      if (error) throw error;
      return data as CareMessageSent;
    },
  },
  delegation: {
    getAll: async () => {
      const { data, error } = await supabase
        .from('delegation_queue')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as DelegationTask[];
    },
    getPending: async () => {
      const { data, error } = await supabase
        .from('delegation_queue')
        .select('*')
        .neq('status', 'completed')
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as DelegationTask[];
    },
    create: async (task: Omit<DelegationTask, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('delegation_queue')
        .insert([task])
        .select()
        .single();
      if (error) throw error;
      return data as DelegationTask;
    },
    update: async (id: string, updates: Partial<DelegationTask>) => {
      const { data, error } = await supabase
        .from('delegation_queue')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as DelegationTask;
    },
    delete: async (id: string) => {
      const { error } = await supabase
        .from('delegation_queue')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
  },
  sabbathSettings: {
    get: async (profileId: string) => {
      const { data, error } = await supabase
        .from('sabbath_settings')
        .select('*')
        .eq('profile_id', profileId)
        .maybeSingle();
      if (error) throw error;
      return data as SabbathSettings | null;
    },
    upsert: async (settings: Omit<SabbathSettings, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('sabbath_settings')
        .upsert([{ ...settings, updated_at: new Date().toISOString() }], { onConflict: 'profile_id' })
        .select()
        .single();
      if (error) throw error;
      return data as SabbathSettings;
    },
  },
  meetingReports: {
    getLatest: async (reportType: string) => {
      const { data, error } = await supabase
        .from('meeting_reports')
        .select('*')
        .eq('report_type', reportType)
        .order('report_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as MeetingReport | null;
    },
    create: async (report: Omit<MeetingReport, 'id'>) => {
      const { data, error } = await supabase
        .from('meeting_reports')
        .insert([report])
        .select()
        .single();
      if (error) throw error;
      return data as MeetingReport;
    },
  },
};
