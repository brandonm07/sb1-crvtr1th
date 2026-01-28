import { useState, useEffect } from 'react';
import {
  AlertCircle, Users, Gift, Calendar, Heart, Clock, Send,
  MessageSquare, Mail, Smartphone, Check, X, Plus, ChevronRight,
  ArrowRight, Moon, Sun, Phone, FileText, TrendingUp, UserPlus,
  AlertTriangle, Trash2, Edit2
} from 'lucide-react';
import { db } from '../lib/db';
import type {
  Member, CareMessageTemplate, DelegationTask, SabbathSettings,
  Donation
} from '../lib/db';
import { supabase } from '../lib/supabase';

interface PastorDashboardProps {
  members: Member[];
  profileId: string;
}

interface NeedsAttention {
  member: Member;
  reasons: string[];
  priority: 'high' | 'medium' | 'low';
}

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function PastorDashboard({ members, profileId }: PastorDashboardProps) {
  const [activeSection, setActiveSection] = useState<'needs' | 'care' | 'meeting' | 'delegate' | 'sabbath'>('needs');
  const [needsAttention, setNeedsAttention] = useState<NeedsAttention[]>([]);
  const [templates, setTemplates] = useState<CareMessageTemplate[]>([]);
  const [delegationTasks, setDelegationTasks] = useState<DelegationTask[]>([]);
  const [sabbathSettings, setSabbathSettings] = useState<SabbathSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<CareMessageTemplate | null>(null);
  const [messageType, setMessageType] = useState<'email' | 'text'>('email');
  const [customMessage, setCustomMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [showNewTask, setShowNewTask] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium' as const, assigned_to: '', due_date: '' });
  const [meetingReport, setMeetingReport] = useState<Record<string, unknown> | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  useEffect(() => {
    loadData();
  }, [members, profileId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [templatesData, tasksData, settingsData] = await Promise.all([
        db.careTemplates.getAll(),
        db.delegation.getPending(),
        db.sabbathSettings.get(profileId),
      ]);
      setTemplates(templatesData);
      setDelegationTasks(tasksData);
      setSabbathSettings(settingsData);
      analyzeWhoNeedsAttention();
    } catch (error) {
      console.error('Error loading pastor dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const analyzeWhoNeedsAttention = () => {
    const today = new Date();
    const needs: NeedsAttention[] = [];

    members.forEach(member => {
      const reasons: string[] = [];
      let priority: 'high' | 'medium' | 'low' = 'low';

      if (member.birthday) {
        const bday = new Date(member.birthday + 'T00:00:00');
        const thisYearBday = new Date(today.getFullYear(), bday.getMonth(), bday.getDate());
        const daysUntilBday = Math.ceil((thisYearBday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (daysUntilBday >= 0 && daysUntilBday <= 7) {
          reasons.push(daysUntilBday === 0 ? 'Birthday today!' : `Birthday in ${daysUntilBday} day${daysUntilBday > 1 ? 's' : ''}`);
          priority = daysUntilBday === 0 ? 'high' : 'medium';
        }
      }

      if (member.last_visit) {
        const lastVisit = new Date(member.last_visit);
        const weeksSinceVisit = Math.floor((today.getTime() - lastVisit.getTime()) / (1000 * 60 * 60 * 24 * 7));
        if (weeksSinceVisit >= 3) {
          reasons.push(`Haven't seen in ${weeksSinceVisit} weeks`);
          priority = weeksSinceVisit >= 6 ? 'high' : 'medium';
        }
      }

      if (member.status === 'New') {
        reasons.push('New member - needs follow-up');
        priority = 'high';
      }

      if (member.status === 'Inactive') {
        reasons.push('Marked inactive - consider reaching out');
        priority = 'medium';
      }

      if (reasons.length > 0) {
        needs.push({ member, reasons, priority });
      }
    });

    needs.sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    setNeedsAttention(needs);
  };

  const handleSendMessage = async () => {
    if (!selectedMember || (!selectedTemplate && !customMessage)) return;

    setSendingMessage(true);
    try {
      const body = customMessage || selectedTemplate?.body.replace(/{name}/g, selectedMember.name.split(' ')[0]) || '';
      const subject = selectedTemplate?.subject || 'Message from Pastor';

      await db.careMessages.create({
        member_id: selectedMember.id,
        template_id: selectedTemplate?.id || null,
        message_type: messageType,
        subject,
        body,
        sent_at: new Date().toISOString(),
        sent_by: profileId,
      });

      if (messageType === 'email' && selectedMember.email) {
        window.location.href = `mailto:${selectedMember.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      } else if (messageType === 'text' && selectedMember.mobile_phone) {
        window.location.href = `sms:${selectedMember.mobile_phone.replace(/\D/g, '')}?body=${encodeURIComponent(body)}`;
      }

      setSelectedMember(null);
      setSelectedTemplate(null);
      setCustomMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleAddTask = async () => {
    if (!newTask.title) return;

    try {
      const created = await db.delegation.create({
        ...newTask,
        status: newTask.assigned_to ? 'assigned' : 'pending',
        created_by: profileId,
        due_date: newTask.due_date || null,
        completed_at: null,
      });
      setDelegationTasks([created, ...delegationTasks]);
      setNewTask({ title: '', description: '', priority: 'medium', assigned_to: '', due_date: '' });
      setShowNewTask(false);
    } catch (error) {
      console.error('Error adding task:', error);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      const updated = await db.delegation.update(taskId, {
        status: 'completed',
        completed_at: new Date().toISOString()
      });
      setDelegationTasks(delegationTasks.filter(t => t.id !== taskId));
    } catch (error) {
      console.error('Error completing task:', error);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await db.delegation.delete(taskId);
      setDelegationTasks(delegationTasks.filter(t => t.id !== taskId));
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const handleSaveSabbath = async () => {
    if (!sabbathSettings) return;

    try {
      await db.sabbathSettings.upsert(sabbathSettings);
    } catch (error) {
      console.error('Error saving sabbath settings:', error);
    }
  };

  const generateMeetingReport = async () => {
    setGeneratingReport(true);
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: recentDonations } = await supabase
        .from('donations')
        .select('amount, donation_type')
        .gte('donation_date', thirtyDaysAgo.toISOString().split('T')[0]);

      const totalGiving = recentDonations?.reduce((sum, d) => sum + Number(d.amount), 0) || 0;
      const givingByType: Record<string, number> = {};
      recentDonations?.forEach(d => {
        givingByType[d.donation_type] = (givingByType[d.donation_type] || 0) + Number(d.amount);
      });

      const newMembers = members.filter(m => m.status === 'New').length;
      const activeMembers = members.filter(m => m.status === 'Active').length;
      const inactiveMembers = members.filter(m => m.status === 'Inactive').length;

      const { data: prayerRequests } = await supabase
        .from('prayer_requests')
        .select('*')
        .eq('answered', false);

      const upcomingBirthdays = members.filter(m => {
        if (!m.birthday) return false;
        const bday = new Date(m.birthday + 'T00:00:00');
        const today = new Date();
        const thisYearBday = new Date(today.getFullYear(), bday.getMonth(), bday.getDate());
        const daysUntil = Math.ceil((thisYearBday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return daysUntil >= 0 && daysUntil <= 14;
      });

      const report = {
        generatedAt: new Date().toISOString(),
        membership: {
          total: members.length,
          active: activeMembers,
          new: newMembers,
          inactive: inactiveMembers,
        },
        giving: {
          last30Days: totalGiving,
          byType: givingByType,
        },
        pastoralConcerns: {
          needingAttention: needsAttention.filter(n => n.priority === 'high').length,
          activePrayerRequests: prayerRequests?.length || 0,
        },
        upcomingBirthdays: upcomingBirthdays.map(m => ({
          name: m.name,
          date: m.birthday,
        })),
        pendingDelegations: delegationTasks.length,
      };

      await db.meetingReports.create({
        report_type: 'elder_meeting',
        report_date: new Date().toISOString().split('T')[0],
        content: report,
        generated_at: new Date().toISOString(),
        generated_by: profileId,
      });

      setMeetingReport(report);
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setGeneratingReport(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
      case 'urgent':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'medium':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      default:
        return 'bg-stone-100 text-stone-600 border-stone-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {[
          { id: 'needs', label: 'Who Needs Me', icon: Users, count: needsAttention.filter(n => n.priority === 'high').length },
          { id: 'care', label: 'Care Messages', icon: MessageSquare },
          { id: 'meeting', label: 'Meeting Prep', icon: FileText },
          { id: 'delegate', label: 'Delegation Queue', icon: ArrowRight, count: delegationTasks.length },
          { id: 'sabbath', label: 'Sabbath Protection', icon: Moon },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSection(tab.id as typeof activeSection)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium whitespace-nowrap transition-all ${
              activeSection === tab.id
                ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-lg'
                : 'bg-white text-stone-600 hover:bg-stone-50 border border-stone-200'
            }`}
          >
            <tab.icon size={18} />
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                activeSection === tab.id ? 'bg-white/20' : 'bg-red-100 text-red-700'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeSection === 'needs' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-red-600 to-orange-600 rounded-2xl p-6 text-white">
            <h2 className="text-xl font-bold mb-2">Who Needs Your Attention</h2>
            <p className="text-white/80">Members who may need a call, visit, or message from you today.</p>
          </div>

          {needsAttention.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-stone-100">
              <Check size={48} className="mx-auto text-emerald-500 mb-4" />
              <h3 className="text-lg font-bold text-stone-800 mb-2">All Caught Up!</h3>
              <p className="text-stone-500">No members need immediate attention right now.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {needsAttention.map(({ member, reasons, priority }) => (
                <div
                  key={member.id}
                  className={`bg-white rounded-xl p-4 border-l-4 shadow-sm hover:shadow-md transition-all ${
                    priority === 'high' ? 'border-l-red-500' : priority === 'medium' ? 'border-l-orange-500' : 'border-l-stone-300'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      {member.photo_url ? (
                        <img src={member.photo_url} alt={member.name} className="w-12 h-12 rounded-full object-cover" />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white font-bold">
                          {member.avatar}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-stone-800">{member.name}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(priority)}`}>
                          {priority === 'high' ? 'Urgent' : priority === 'medium' ? 'Soon' : 'When Available'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {reasons.map((reason, i) => (
                          <span key={i} className="text-sm text-stone-600 flex items-center gap-1">
                            <AlertCircle size={14} className="text-orange-500" />
                            {reason}
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setSelectedMember(member); setMessageType('email'); setActiveSection('care'); }}
                          className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
                        >
                          <Mail size={14} />
                          Email
                        </button>
                        {member.mobile_phone && (
                          <button
                            onClick={() => { setSelectedMember(member); setMessageType('text'); setActiveSection('care'); }}
                            className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium hover:bg-emerald-100 transition-colors"
                          >
                            <Smartphone size={14} />
                            Text
                          </button>
                        )}
                        {(member.phone || member.mobile_phone) && (
                          <a
                            href={`tel:${(member.mobile_phone || member.phone).replace(/\D/g, '')}`}
                            className="flex items-center gap-1 px-3 py-1.5 bg-stone-50 text-stone-700 rounded-lg text-sm font-medium hover:bg-stone-100 transition-colors"
                          >
                            <Phone size={14} />
                            Call
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeSection === 'care' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-6 text-white">
            <h2 className="text-xl font-bold mb-2">One-Click Care Messages</h2>
            <p className="text-white/80">Send thoughtful messages to members with just a few clicks.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-stone-100">
              <h3 className="font-bold text-stone-800 mb-4">1. Select a Member</h3>
              <div className="space-y-2 max-h-64 overflow-auto">
                {members.map(member => (
                  <button
                    key={member.id}
                    onClick={() => setSelectedMember(member)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all ${
                      selectedMember?.id === member.id
                        ? 'bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200'
                        : 'bg-stone-50 hover:bg-stone-100 border-2 border-transparent'
                    }`}
                  >
                    {member.photo_url ? (
                      <img src={member.photo_url} alt={member.name} className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white text-sm font-bold">
                        {member.avatar}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-stone-800 truncate">{member.name}</p>
                      <div className="flex items-center gap-2 text-xs text-stone-500">
                        {member.email && <span className="flex items-center gap-1"><Mail size={10} />Email</span>}
                        {member.mobile_phone && <span className="flex items-center gap-1"><Smartphone size={10} />Text</span>}
                      </div>
                    </div>
                    {selectedMember?.id === member.id && <Check size={18} className="text-red-600" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-6 border border-stone-100">
                <h3 className="font-bold text-stone-800 mb-4">2. Choose Message Type</h3>
                <div className="flex gap-3">
                  <button
                    onClick={() => setMessageType('email')}
                    disabled={!selectedMember?.email}
                    className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-xl font-medium transition-all ${
                      messageType === 'email' && selectedMember?.email
                        ? 'bg-blue-600 text-white'
                        : selectedMember?.email
                        ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                        : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    <Mail size={20} />
                    Email
                  </button>
                  <button
                    onClick={() => setMessageType('text')}
                    disabled={!selectedMember?.mobile_phone}
                    className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-xl font-medium transition-all ${
                      messageType === 'text' && selectedMember?.mobile_phone
                        ? 'bg-emerald-600 text-white'
                        : selectedMember?.mobile_phone
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    <Smartphone size={20} />
                    Text
                  </button>
                </div>
                {selectedMember && !selectedMember.mobile_phone && messageType === 'text' && (
                  <p className="text-sm text-orange-600 mt-2 flex items-center gap-1">
                    <AlertTriangle size={14} />
                    No mobile number on file
                  </p>
                )}
              </div>

              <div className="bg-white rounded-2xl p-6 border border-stone-100">
                <h3 className="font-bold text-stone-800 mb-4">3. Select a Template</h3>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-auto">
                  {templates.map(template => (
                    <button
                      key={template.id}
                      onClick={() => { setSelectedTemplate(template); setCustomMessage(''); }}
                      className={`p-3 rounded-xl text-left transition-all text-sm ${
                        selectedTemplate?.id === template.id
                          ? 'bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200'
                          : 'bg-stone-50 hover:bg-stone-100 border-2 border-transparent'
                      }`}
                    >
                      <p className="font-medium text-stone-800">{template.name}</p>
                      <p className="text-xs text-stone-500 capitalize">{template.category}</p>
                    </button>
                  ))}
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-medium text-stone-700 mb-2">Or write custom message:</label>
                  <textarea
                    value={customMessage}
                    onChange={(e) => { setCustomMessage(e.target.value); setSelectedTemplate(null); }}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none resize-none text-sm"
                    rows={3}
                    placeholder="Write your own message..."
                  />
                </div>
              </div>
            </div>
          </div>

          {(selectedTemplate || customMessage) && selectedMember && (
            <div className="bg-white rounded-2xl p-6 border border-stone-100">
              <h3 className="font-bold text-stone-800 mb-4">Preview & Send</h3>
              <div className="bg-stone-50 rounded-xl p-4 mb-4">
                <p className="text-sm text-stone-500 mb-1">To: {selectedMember.name} ({messageType === 'email' ? selectedMember.email : selectedMember.mobile_phone})</p>
                {messageType === 'email' && selectedTemplate && (
                  <p className="text-sm font-medium text-stone-700 mb-2">Subject: {selectedTemplate.subject}</p>
                )}
                <p className="text-stone-700 whitespace-pre-wrap">
                  {customMessage || selectedTemplate?.body.replace(/{name}/g, selectedMember.name.split(' ')[0])}
                </p>
              </div>
              <button
                onClick={handleSendMessage}
                disabled={sendingMessage}
                className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:shadow-lg transition-all disabled:opacity-50"
              >
                {sendingMessage ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send size={18} />
                    Open {messageType === 'email' ? 'Email Client' : 'Messages'} to Send
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {activeSection === 'meeting' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 text-white">
            <h2 className="text-xl font-bold mb-2">Meeting Prep Generator</h2>
            <p className="text-white/80">Auto-generate comprehensive reports for elder meetings, board meetings, and more.</p>
          </div>

          {!meetingReport ? (
            <div className="bg-white rounded-2xl p-8 border border-stone-100 text-center">
              <FileText size={48} className="mx-auto text-stone-300 mb-4" />
              <h3 className="text-lg font-bold text-stone-800 mb-2">Generate Meeting Report</h3>
              <p className="text-stone-500 mb-6">Compile attendance trends, giving summary, pastoral concerns, and more.</p>
              <button
                onClick={generateMeetingReport}
                disabled={generatingReport}
                className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-6 py-3 rounded-xl font-medium flex items-center justify-center gap-2 mx-auto hover:shadow-lg transition-all disabled:opacity-50"
              >
                {generatingReport ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <FileText size={18} />
                    Generate Report
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl p-4 border border-stone-100">
                  <div className="flex items-center gap-2 text-stone-500 text-sm mb-2">
                    <Users size={16} />
                    Total Members
                  </div>
                  <p className="text-2xl font-bold text-stone-800">{(meetingReport.membership as Record<string, number>)?.total || 0}</p>
                  <p className="text-sm text-emerald-600">+{(meetingReport.membership as Record<string, number>)?.new || 0} new</p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-stone-100">
                  <div className="flex items-center gap-2 text-stone-500 text-sm mb-2">
                    <TrendingUp size={16} />
                    Active Members
                  </div>
                  <p className="text-2xl font-bold text-stone-800">{(meetingReport.membership as Record<string, number>)?.active || 0}</p>
                  <p className="text-sm text-stone-500">{(meetingReport.membership as Record<string, number>)?.inactive || 0} inactive</p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-stone-100">
                  <div className="flex items-center gap-2 text-stone-500 text-sm mb-2">
                    <Heart size={16} />
                    Prayer Requests
                  </div>
                  <p className="text-2xl font-bold text-stone-800">{(meetingReport.pastoralConcerns as Record<string, number>)?.activePrayerRequests || 0}</p>
                  <p className="text-sm text-orange-600">{(meetingReport.pastoralConcerns as Record<string, number>)?.needingAttention || 0} need attention</p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-stone-100">
                  <div className="flex items-center gap-2 text-stone-500 text-sm mb-2">
                    <Gift size={16} />
                    Giving (30 days)
                  </div>
                  <p className="text-2xl font-bold text-emerald-600">${((meetingReport.giving as Record<string, number>)?.last30Days || 0).toLocaleString()}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-6 border border-stone-100">
                  <h4 className="font-bold text-stone-800 mb-4">Giving by Category</h4>
                  <div className="space-y-3">
                    {Object.entries((meetingReport.giving as Record<string, Record<string, number>>)?.byType || {}).map(([type, amount]) => (
                      <div key={type} className="flex items-center justify-between">
                        <span className="text-stone-600 capitalize">{type.replace('_', ' ')}</span>
                        <span className="font-semibold text-stone-800">${amount.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-6 border border-stone-100">
                  <h4 className="font-bold text-stone-800 mb-4">Upcoming Birthdays</h4>
                  <div className="space-y-2">
                    {((meetingReport.upcomingBirthdays as Array<{name: string, date: string}>) || []).map((b, i) => (
                      <div key={i} className="flex items-center justify-between p-2 bg-stone-50 rounded-lg">
                        <span className="text-stone-700">{b.name}</span>
                        <span className="text-sm text-stone-500">
                          {new Date(b.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    ))}
                    {((meetingReport.upcomingBirthdays as Array<unknown>) || []).length === 0 && (
                      <p className="text-stone-500 text-sm">No birthdays in the next 2 weeks</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => window.print()}
                  className="flex-1 bg-white border border-stone-200 text-stone-700 py-3 rounded-xl font-medium hover:bg-stone-50 transition-colors"
                >
                  Print Report
                </button>
                <button
                  onClick={() => setMeetingReport(null)}
                  className="px-6 py-3 border border-stone-200 text-stone-600 rounded-xl hover:bg-stone-50 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeSection === 'delegate' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-orange-600 to-amber-600 rounded-2xl p-6 text-white">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold mb-2">Delegation Queue</h2>
                <p className="text-white/80">Tasks that don't need your direct attention - route them to the right people.</p>
              </div>
              <button
                onClick={() => setShowNewTask(true)}
                className="bg-white/20 hover:bg-white/30 p-3 rounded-xl transition-colors"
              >
                <Plus size={20} />
              </button>
            </div>
          </div>

          {showNewTask && (
            <div className="bg-white rounded-2xl p-6 border border-stone-100">
              <h3 className="font-bold text-stone-800 mb-4">Add Task to Delegate</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Task *</label>
                  <input
                    type="text"
                    value={newTask.title}
                    onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                    placeholder="What needs to be done?"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Details</label>
                  <textarea
                    value={newTask.description}
                    onChange={e => setNewTask({ ...newTask, description: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none resize-none"
                    rows={2}
                    placeholder="Any additional context..."
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">Priority</label>
                    <select
                      value={newTask.priority}
                      onChange={e => setNewTask({ ...newTask, priority: e.target.value as 'low' | 'medium' | 'high' })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">Assign To</label>
                    <input
                      type="text"
                      value={newTask.assigned_to}
                      onChange={e => setNewTask({ ...newTask, assigned_to: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                      placeholder="Name or role"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">Due Date</label>
                    <input
                      type="date"
                      value={newTask.due_date}
                      onChange={e => setNewTask({ ...newTask, due_date: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                    />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleAddTask}
                    disabled={!newTask.title}
                    className="flex-1 bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-xl font-medium disabled:opacity-50"
                  >
                    Add to Queue
                  </button>
                  <button
                    onClick={() => setShowNewTask(false)}
                    className="px-6 py-3 border border-stone-200 text-stone-600 rounded-xl"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {delegationTasks.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-stone-100">
              <Check size={48} className="mx-auto text-emerald-500 mb-4" />
              <h3 className="text-lg font-bold text-stone-800 mb-2">Queue Empty</h3>
              <p className="text-stone-500">No tasks waiting to be delegated.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {delegationTasks.map(task => (
                <div key={task.id} className="bg-white rounded-xl p-4 border border-stone-100 hover:shadow-md transition-all">
                  <div className="flex items-start gap-4">
                    <button
                      onClick={() => handleCompleteTask(task.id)}
                      className="mt-1 w-6 h-6 rounded-full border-2 border-stone-300 hover:border-emerald-500 hover:bg-emerald-50 flex items-center justify-center transition-colors"
                    >
                      <Check size={14} className="text-emerald-500 opacity-0 hover:opacity-100" />
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-stone-800">{task.title}</h4>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        {task.status === 'assigned' && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                            Assigned
                          </span>
                        )}
                      </div>
                      {task.description && <p className="text-sm text-stone-600 mb-2">{task.description}</p>}
                      <div className="flex items-center gap-4 text-xs text-stone-500">
                        {task.assigned_to && (
                          <span className="flex items-center gap-1">
                            <Users size={12} />
                            {task.assigned_to}
                          </span>
                        )}
                        {task.due_date && (
                          <span className="flex items-center gap-1">
                            <Calendar size={12} />
                            Due {new Date(task.due_date).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-2 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeSection === 'sabbath' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-slate-700 to-slate-900 rounded-2xl p-6 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Moon size={24} />
              <h2 className="text-xl font-bold">Sabbath Protection</h2>
            </div>
            <p className="text-white/80">Set boundaries for your rest day. Protect your time for renewal.</p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-stone-100">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold text-stone-800">Enable Sabbath Mode</h3>
                <p className="text-sm text-stone-500">When active, shows a gentle reminder to respect your rest day</p>
              </div>
              <button
                onClick={() => setSabbathSettings(prev => prev ? { ...prev, is_active: !prev.is_active } : {
                  id: '',
                  profile_id: profileId,
                  sabbath_day: 1,
                  start_time: '18:00',
                  end_time: '18:00',
                  is_active: true,
                  auto_response_message: 'I am currently observing a rest day. For emergencies, please contact the church office.',
                  emergency_contact: '',
                })}
                className={`relative w-14 h-8 rounded-full transition-colors ${
                  sabbathSettings?.is_active ? 'bg-emerald-500' : 'bg-stone-300'
                }`}
              >
                <div className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow-md transition-transform ${
                  sabbathSettings?.is_active ? 'translate-x-7' : 'translate-x-1'
                }`} />
              </button>
            </div>

            {sabbathSettings?.is_active && (
              <div className="space-y-4 pt-4 border-t border-stone-100">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-2">Rest Day</label>
                  <select
                    value={sabbathSettings.sabbath_day}
                    onChange={e => setSabbathSettings({ ...sabbathSettings, sabbath_day: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                  >
                    {DAYS_OF_WEEK.map((day, i) => (
                      <option key={i} value={i}>{day}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-2">Starts At</label>
                    <input
                      type="time"
                      value={sabbathSettings.start_time}
                      onChange={e => setSabbathSettings({ ...sabbathSettings, start_time: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-2">Ends At</label>
                    <input
                      type="time"
                      value={sabbathSettings.end_time}
                      onChange={e => setSabbathSettings({ ...sabbathSettings, end_time: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-2">Auto-Response Message</label>
                  <textarea
                    value={sabbathSettings.auto_response_message}
                    onChange={e => setSabbathSettings({ ...sabbathSettings, auto_response_message: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none resize-none"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-2">Emergency Contact</label>
                  <input
                    type="text"
                    value={sabbathSettings.emergency_contact}
                    onChange={e => setSabbathSettings({ ...sabbathSettings, emergency_contact: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"
                    placeholder="Church office, assistant pastor, etc."
                  />
                </div>

                <button
                  onClick={handleSaveSabbath}
                  className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-xl font-medium hover:shadow-lg transition-all"
                >
                  Save Settings
                </button>
              </div>
            )}
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <Sun size={20} className="text-amber-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-amber-800">Remember</h4>
                <p className="text-sm text-amber-700">Sabbath rest is biblical and essential. You serve better when you rest well. Guard this time fiercely.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
