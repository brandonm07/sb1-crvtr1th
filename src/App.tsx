import React, { useState, useEffect } from 'react';
import { Search, Users, Calendar, Mail, Heart, Settings, Home, Plus, ChevronRight, Phone, MapPin, Clock, TrendingUp, Bell, Edit2, Trash2, X, Check, DollarSign, Send, UserPlus, Star, Gift, BookOpen, Music, FileText, CheckCircle, AlertCircle, Play, Pause, RotateCcw, Save, LogOut, Shield, Receipt, Download, Printer, ExternalLink } from 'lucide-react';
import { db } from './lib/db';
import type { Member, Event, Sermon, Task, PrayerRequest, Visit } from './lib/db';
import Login from './components/Login';
import { useAuth } from './lib/auth';
import MemberManagement from './components/MemberManagement';
import GivingManagement from './components/GivingManagement';
import ContributionStatement from './components/ContributionStatement';
import PastorDashboard from './components/PastorDashboard';
import { exportMembersToExcel, openMailingLabelsWindow, getMembersWithAddresses } from './lib/export';

const ministryGroups = [
  { id: 1, name: 'Worship Team', members: 24, icon: Music, color: '#DC2626' },
  { id: 2, name: 'Youth Ministry', members: 45, icon: Star, color: '#EA580C' },
  { id: 3, name: "Children's Ministry", members: 32, icon: Gift, color: '#B91C1C' },
  { id: 4, name: 'Small Groups', members: 18, icon: BookOpen, color: '#9A3412' },
];

const ROLE_LABELS: Record<string, string> = {
  senior_pastor: 'Senior Pastor',
  assistant_pastor: 'Assistant Pastor',
  staff: 'Office Administrator',
  member: 'Member',
};

export default function MinistryHub() {
  const { user, profile, loading: authLoading, signOut, isLeadership } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [members, setMembers] = useState<Member[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [showNotifications, setShowNotifications] = useState(false);
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [prayerList, setPrayerList] = useState<PrayerRequest[]>([]);
  const [editingSermon, setEditingSermon] = useState<Sermon | null>(null);
  const [newTask, setNewTask] = useState('');
  const [showAddPrayer, setShowAddPrayer] = useState(false);
  const [newPrayer, setNewPrayer] = useState({ person: '', request: '' });
  const [visits, setVisits] = useState<Visit[]>([]);
  const [quickNote, setQuickNote] = useState('');
  const [timer, setTimer] = useState({ mins: 25, secs: 0, running: false });
  const [newMember, setNewMember] = useState({ name: '', email: '', phone: '', status: 'New', notes: '', birthday: '' });
  const [newEvent, setNewEvent] = useState({ title: '', date: '', time: '', location: '', type: 'worship' });
  const [loading, setLoading] = useState(true);
  const [showMemberManagement, setShowMemberManagement] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [givingSubTab, setGivingSubTab] = useState<'donations' | 'statements'>('donations');

  const churchInfo = {
    name: 'Grace Community Church',
    address: '123 Faith Street',
    city: 'Springfield',
    state: 'IL',
    zip: '62701',
    phone: '(555) 123-4567',
    ein: '12-3456789',
  };

  const canAccessSermons = isLeadership();

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user]);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [membersData, eventsData, sermonsData, tasksData, prayersData, visitsData] = await Promise.all([
        db.members.getAll(),
        db.events.getAll(),
        db.sermons.getAll(),
        db.tasks.getAll(),
        db.prayerRequests.getAll(),
        db.visits.getAll(),
      ]);
      setMembers(membersData);
      setEvents(eventsData);
      setSermons(sermonsData);
      setTasks(tasksData);
      setPrayerList(prayersData);
      setVisits(visitsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let i: NodeJS.Timeout;
    if (timer.running) {
      i = setInterval(() => {
        setTimer(p => {
          if (p.secs === 0) {
            if (p.mins === 0) return { ...p, running: false };
            return { ...p, mins: p.mins - 1, secs: 59 };
          }
          return { ...p, secs: p.secs - 1 };
        });
      }, 1000);
    }
    return () => clearInterval(i);
  }, [timer.running]);

  const filtered = members.filter(m => {
    const search = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || m.email.toLowerCase().includes(searchQuery.toLowerCase());
    const filter = filterStatus === 'all' || m.status.toLowerCase() === filterStatus.toLowerCase();
    return search && filter;
  });

  const stats = { total: members.length, active: members.filter(m => m.status === 'Active').length, newV: members.filter(m => m.status === 'New').length, giving: members.reduce((s, m) => s + m.giving_total, 0) };

  const addMember = async () => {
    if (newMember.name && newMember.email) {
      try {
        const memberData = {
          name: newMember.name,
          email: newMember.email,
          phone: newMember.phone,
          status: newMember.status,
          notes: newMember.notes,
          birthday: newMember.birthday,
          avatar: newMember.name.split(' ').map(n => n[0]).join(''),
          member_since: '2024',
          last_visit: '2024-01-15',
          giving_total: 0,
          groups: []
        };
        const created = await db.members.create(memberData);
        setMembers([...members, created]);
        setNewMember({ name: '', email: '', phone: '', status: 'New', notes: '', birthday: '' });
        setShowAddMember(false);
      } catch (error) {
        console.error('Error adding member:', error);
      }
    }
  };

  const addEvent = async () => {
    if (newEvent.title && newEvent.date) {
      try {
        const created = await db.events.create({ ...newEvent, attendees: 0 });
        setEvents([...events, created]);
        setNewEvent({ title: '', date: '', time: '', location: '', type: 'worship' });
        setShowAddEvent(false);
      } catch (error) {
        console.error('Error adding event:', error);
      }
    }
  };

  const toggleTask = async (id: string) => {
    try {
      const task = tasks.find(t => t.id === id);
      if (task) {
        const updated = await db.tasks.update(id, { completed: !task.completed });
        setTasks(tasks.map(t => t.id === id ? updated : t));
      }
    } catch (error) {
      console.error('Error toggling task:', error);
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await db.tasks.delete(id);
      setTasks(tasks.filter(t => t.id !== id));
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const addTask = async () => {
    if (newTask.trim()) {
      try {
        const created = await db.tasks.create({ text: newTask, priority: 'medium', completed: false, category: 'general' });
        setTasks([...tasks, created]);
        setNewTask('');
      } catch (error) {
        console.error('Error adding task:', error);
      }
    }
  };

  const addPrayer = async () => {
    if (newPrayer.person && newPrayer.request) {
      try {
        const created = await db.prayerRequests.create({ ...newPrayer, date: '2024-01-15', answered: false });
        setPrayerList([...prayerList, created]);
        setNewPrayer({ person: '', request: '' });
        setShowAddPrayer(false);
      } catch (error) {
        console.error('Error adding prayer:', error);
      }
    }
  };

  const markAnswered = async (id: string) => {
    try {
      const updated = await db.prayerRequests.update(id, { answered: true });
      setPrayerList(prayerList.map(p => p.id === id ? updated : p));
    } catch (error) {
      console.error('Error marking answered:', error);
    }
  };

  const saveSermon = async () => {
    if (!editingSermon) return;

    try {
      if (editingSermon.id) {
        const updated = await db.sermons.update(editingSermon.id, editingSermon);
        setSermons(sermons.map(s => s.id === editingSermon.id ? updated : s));
      } else {
        const created = await db.sermons.create(editingSermon);
        setSermons([...sermons, created]);
      }
      setEditingSermon(null);
    } catch (error) {
      console.error('Error saving sermon:', error);
    }
  };

  const deleteMember = async (id: string) => {
    try {
      await db.members.delete(id);
      setMembers(members.filter(m => m.id !== id));
      setSelectedMember(null);
    } catch (error) {
      console.error('Error deleting member:', error);
    }
  };

  const Nav = ({ icon: Icon, label, tab }: { icon: React.ElementType; label: string; tab: string }) => (
    <button onClick={() => setActiveTab(tab)} className={`flex items-center gap-3 px-4 py-3 rounded-xl w-full text-left transition-all ${activeTab === tab ? 'bg-gradient-to-r from-red-600/20 to-orange-600/20 text-red-700 font-medium' : 'text-stone-600 hover:bg-stone-100'}`}>
      <Icon size={20} className={activeTab === tab ? 'text-red-600' : ''} /><span>{label}</span>
    </button>
  );

  const Stat = ({ icon: Icon, label, value, trend, color }: { icon: React.ElementType; label: string; value: string | number; trend?: string; color: string }) => (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100 hover:shadow-md transition-all">
      <div className="flex justify-between"><div className={`p-3 rounded-xl ${color}`}><Icon size={24} className="text-white" /></div>{trend && <div className="text-emerald-600 text-sm font-medium bg-emerald-50 px-2 py-1 rounded-full flex items-center gap-1"><TrendingUp size={14} />{trend}</div>}</div>
      <p className="text-3xl font-bold text-stone-800 mt-4">{value}</p><p className="text-stone-500 text-sm mt-1">{label}</p>
    </div>
  );

  const Modal = ({ show, onClose, title, children }: { show: boolean; onClose: () => void; title: string; children: React.ReactNode }) => show ? (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-auto">
        <div className="flex justify-between p-6 border-b"><h2 className="text-xl font-bold text-stone-800">{title}</h2><button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-full"><X size={20} /></button></div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  ) : null;

  const Dashboard = () => (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-stone-800">Welcome back, {profile?.full_name || 'User'}</h1>
        <p className="text-stone-500 mt-1">Here's what's happening today</p>
        {profile && (
          <span className={`inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full text-xs font-medium ${
            profile.role === 'senior_pastor' ? 'bg-red-100 text-red-700' :
            profile.role === 'assistant_pastor' ? 'bg-orange-100 text-orange-700' :
            profile.role === 'staff' ? 'bg-blue-100 text-blue-700' : 'bg-stone-100 text-stone-600'
          }`}>
            <Shield size={12} />
            {ROLE_LABELS[profile.role]}
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={Users} label="Total Members" value={stats.total} trend="+12%" color="bg-gradient-to-br from-red-500 to-orange-600" />
        <Stat icon={Heart} label="Active Members" value={stats.active} color="bg-gradient-to-br from-emerald-400 to-teal-500" />
        <Stat icon={UserPlus} label="New Visitors" value={stats.newV} trend="+5" color="bg-gradient-to-br from-blue-400 to-cyan-500" />
        <Stat icon={DollarSign} label="YTD Giving" value={`$${(stats.giving/1000).toFixed(1)}k`} trend="+8%" color="bg-gradient-to-br from-emerald-500 to-teal-600" />
      </div>
      <div className="bg-gradient-to-r from-red-600 to-orange-600 rounded-2xl p-6 text-white">
        <h2 className="text-lg font-bold mb-4">Quick Actions</h2>
        <div className={`grid grid-cols-2 ${canAccessSermons ? 'md:grid-cols-4' : 'md:grid-cols-3'} gap-3`}>
          {canAccessSermons && (
            <button onClick={() => setActiveTab('sermons')} className="bg-white/20 hover:bg-white/30 rounded-xl p-4 text-center"><FileText size={24} className="mx-auto mb-2" /><span className="text-sm font-medium">Sermon Prep</span></button>
          )}
          <button onClick={() => setActiveTab('prayer')} className="bg-white/20 hover:bg-white/30 rounded-xl p-4 text-center"><Heart size={24} className="mx-auto mb-2" /><span className="text-sm font-medium">Prayer List</span></button>
          <button onClick={() => setActiveTab('tasks')} className="bg-white/20 hover:bg-white/30 rounded-xl p-4 text-center"><CheckCircle size={24} className="mx-auto mb-2" /><span className="text-sm font-medium">My Tasks</span></button>
          <button onClick={() => setActiveTab('visits')} className="bg-white/20 hover:bg-white/30 rounded-xl p-4 text-center"><MapPin size={24} className="mx-auto mb-2" /><span className="text-sm font-medium">Visit Log</span></button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <div className="flex justify-between mb-4"><h2 className="text-lg font-bold text-stone-800">Today's Tasks</h2><span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">{tasks.filter(t => !t.completed).length} pending</span></div>
          <div className="space-y-2">{tasks.filter(t => !t.completed).slice(0, 4).map(t => (
            <div key={t.id} onClick={() => toggleTask(t.id)} className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl cursor-pointer hover:bg-stone-100">
              <div className={`w-5 h-5 rounded-full border-2 ${t.priority === 'high' ? 'border-red-400' : 'border-stone-300'}`} />
              <span className="text-sm text-stone-700">{t.text}</span>
            </div>
          ))}</div>
          <button onClick={() => setActiveTab('tasks')} className="w-full mt-4 text-red-600 text-sm font-medium flex items-center justify-center gap-1">View All <ChevronRight size={16} /></button>
        </div>
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <div className="flex justify-between mb-4"><h2 className="text-lg font-bold text-stone-800">Upcoming Events</h2><button onClick={() => setActiveTab('events')} className="text-red-600 text-sm font-medium flex items-center gap-1">View All <ChevronRight size={16} /></button></div>
          <div className="space-y-3">{events.slice(0, 3).map(e => (
            <div key={e.id} className="p-4 border border-stone-100 rounded-xl">
              <div className="flex justify-between"><div><h3 className="font-semibold text-stone-800">{e.title}</h3><div className="flex items-center gap-3 mt-1 text-sm text-stone-500"><span className="flex items-center gap-1"><Calendar size={14} />{e.date}</span><span className="flex items-center gap-1"><Clock size={14} />{e.time}</span></div></div><span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium h-fit">{e.type}</span></div>
            </div>
          ))}</div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <div className="flex justify-between mb-4"><h2 className="text-lg font-bold text-stone-800">Prayer Requests</h2><button onClick={() => setActiveTab('prayer')} className="text-red-600 text-sm font-medium">View All</button></div>
          <div className="space-y-3">{prayerList.filter(p => !p.answered).slice(0, 3).map(p => (
            <div key={p.id} className="flex gap-3 p-3 bg-red-50 rounded-xl border border-red-100"><Heart size={16} className="text-red-500 mt-0.5" /><div><p className="text-sm font-medium text-stone-800">{p.person}</p><p className="text-sm text-stone-600">{p.request}</p></div></div>
          ))}</div>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <h2 className="text-lg font-bold text-stone-800 mb-4">Ministry Groups</h2>
          <div className="grid grid-cols-2 gap-3">{ministryGroups.map(g => (
            <div key={g.id} className="p-3 rounded-xl border border-stone-100 hover:border-red-200 cursor-pointer">
              <div className="flex items-center gap-2"><div className="p-2 rounded-lg" style={{ backgroundColor: `${g.color}20` }}><g.icon size={16} style={{ color: g.color }} /></div><div><h3 className="font-medium text-stone-800 text-sm">{g.name}</h3><p className="text-xs text-stone-500">{g.members} members</p></div></div>
            </div>
          ))}</div>
        </div>
      </div>
    </div>
  );

  const handleMemberUpdate = (updatedMember: Member) => {
    setMembers(prev => {
      const exists = prev.find(m => m.id === updatedMember.id);
      if (exists) {
        return prev.map(m => m.id === updatedMember.id ? updatedMember : m);
      }
      return [...prev, updatedMember];
    });
  };

  const handleMemberDelete = (id: string) => {
    setMembers(prev => prev.filter(m => m.id !== id));
    setSelectedMember(null);
  };

  const openMemberEditor = (member: Member | null) => {
    setEditingMember(member);
    setShowMemberManagement(true);
  };

  const Members = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-stone-800">Members</h1><p className="text-stone-500 mt-1">Manage your congregation</p></div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => exportMembersToExcel(filtered)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-xl font-medium shadow-lg flex items-center gap-2 transition-colors"><Download size={18} />Export Excel</button>
          <button onClick={() => {
            const opened = openMailingLabelsWindow(filtered);
            if (!opened) {
              alert('Popup was blocked. The labels file has been downloaded instead. Open it in your browser to print.');
            }
          }} disabled={getMembersWithAddresses(filtered).length === 0} className="bg-blue-600 hover:bg-blue-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white px-4 py-3 rounded-xl font-medium shadow-lg flex items-center gap-2 transition-colors"><Printer size={18} />Print Labels ({getMembersWithAddresses(filtered).length})</button>
          <button onClick={() => openMemberEditor(null)} className="bg-gradient-to-r from-red-600 to-orange-600 text-white px-4 py-3 rounded-xl font-medium shadow-lg shadow-red-500/25 flex items-center gap-2"><Plus size={20} />Add Member</button>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1"><Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" /><input type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-12 pr-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" /></div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"><option value="all">All</option><option value="active">Active</option><option value="new">New</option><option value="inactive">Inactive</option></select>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{filtered.map(m => (
        <div key={m.id} onClick={() => setSelectedMember(m)} className="bg-white rounded-xl p-4 border border-stone-100 hover:border-red-200 hover:shadow-md cursor-pointer transition-all">
          <div className="flex items-center gap-4">
            {m.photo_url ? (
              <img src={m.photo_url} alt={m.name} className="w-12 h-12 rounded-full object-cover" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white font-semibold">{m.avatar}</div>
            )}
            <div className="flex-1 min-w-0"><h3 className="font-semibold text-stone-800 truncate">{m.name}</h3><p className="text-sm text-stone-500 truncate">{m.email}</p></div>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${m.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : m.status === 'New' ? 'bg-blue-100 text-blue-700' : 'bg-stone-100 text-stone-600'}`}>{m.status}</span>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex flex-wrap gap-1">
              {m.groups.slice(0, 2).map((g, i) => <span key={i} className="text-xs bg-stone-100 text-stone-600 px-2 py-1 rounded-md">{g}</span>)}
            </div>
            {m.giving_total > 0 && (
              <span className="text-xs text-emerald-600 font-medium">${m.giving_total.toLocaleString()}</span>
            )}
          </div>
          {m.birthday && (
            <div className="mt-2 flex items-center gap-1 text-xs text-stone-500">
              <Gift size={12} />
              {new Date(m.birthday + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </div>
          )}
        </div>
      ))}</div>
    </div>
  );

  const Events = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-stone-800">Events</h1><p className="text-stone-500 mt-1">Manage activities</p></div>
        <button onClick={() => setShowAddEvent(true)} className="bg-gradient-to-r from-red-600 to-orange-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg shadow-red-500/25 flex items-center gap-2"><Plus size={20} />Add Event</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{events.map(e => (
        <div key={e.id} className="bg-white rounded-xl p-4 border border-stone-100 hover:shadow-md">
          <div className="flex justify-between"><div><h3 className="font-semibold text-stone-800">{e.title}</h3><div className="mt-2 text-sm text-stone-500 space-y-1"><div className="flex items-center gap-2"><Calendar size={14} />{e.date}<Clock size={14} className="ml-2" />{e.time}</div><div className="flex items-center gap-2"><MapPin size={14} />{e.location}</div></div></div><span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium h-fit">{e.type}</span></div>
          <div className="mt-3 flex justify-between items-center"><span className="text-sm text-stone-500 flex items-center gap-1"><Users size={14} />{e.attendees} expected</span><button className="text-red-600 text-sm font-medium">Details</button></div>
        </div>
      ))}</div>
    </div>
  );

  const [pastorToolsTab, setPastorToolsTab] = useState<'dashboard' | 'sermons' | 'office'>('dashboard');

  const Sermons = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-stone-800">Pastor Tools</h1><p className="text-stone-500 mt-1">Your command center for pastoral ministry</p></div>
      </div>

      <div className="flex gap-2 border-b border-stone-200 pb-4">
        <button
          onClick={() => setPastorToolsTab('dashboard')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            pastorToolsTab === 'dashboard'
              ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-lg'
              : 'bg-white text-stone-600 hover:bg-stone-50 border border-stone-200'
          }`}
        >
          Pastor Dashboard
        </button>
        <button
          onClick={() => setPastorToolsTab('sermons')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            pastorToolsTab === 'sermons'
              ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-lg'
              : 'bg-white text-stone-600 hover:bg-stone-50 border border-stone-200'
          }`}
        >
          Sermon Prep
        </button>
        <button
          onClick={() => setPastorToolsTab('office')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            pastorToolsTab === 'office'
              ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-lg'
              : 'bg-white text-stone-600 hover:bg-stone-50 border border-stone-200'
          }`}
        >
          Microsoft 365
        </button>
      </div>

      {pastorToolsTab === 'dashboard' && profile && (
        <PastorDashboard members={members} profileId={profile.id} />
      )}

      {pastorToolsTab === 'office' && (
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-6 text-white">
          <h2 className="text-lg font-bold mb-2">Microsoft 365 Integration</h2>
          <p className="text-white/80 text-sm mb-4">Access your Microsoft Office apps directly</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <a href="https://www.office.com/launch/word" target="_blank" rel="noopener noreferrer" className="bg-white/20 hover:bg-white/30 rounded-xl p-4 text-center transition-all flex flex-col items-center gap-2">
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 2h11c.28 0 .5.22.5.5v19c0 .28-.22.5-.5.5h-11c-.28 0-.5-.22-.5-.5v-19c0-.28.22-.5.5-.5zm.5 1v18h10V3H7zm2 3h6v1H9V6zm0 3h6v1H9V9zm0 3h4v1H9v-1z"/></svg>
              <span className="text-sm font-medium">Word</span>
              <ExternalLink size={14} className="opacity-60" />
            </a>
            <a href="https://www.office.com/launch/excel" target="_blank" rel="noopener noreferrer" className="bg-white/20 hover:bg-white/30 rounded-xl p-4 text-center transition-all flex flex-col items-center gap-2">
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 2h11c.28 0 .5.22.5.5v19c0 .28-.22.5-.5.5h-11c-.28 0-.5-.22-.5-.5v-19c0-.28.22-.5.5-.5zM7 3v18h10V3H7zm2 3h2v2H9V6zm3 0h2v2h-2V6zm-3 3h2v2H9V9zm3 0h2v2h-2V9zm-3 3h2v2H9v-2zm3 0h2v2h-2v-2z"/></svg>
              <span className="text-sm font-medium">Excel</span>
              <ExternalLink size={14} className="opacity-60" />
            </a>
            <a href="https://outlook.office.com" target="_blank" rel="noopener noreferrer" className="bg-white/20 hover:bg-white/30 rounded-xl p-4 text-center transition-all flex flex-col items-center gap-2">
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg>
              <span className="text-sm font-medium">Outlook</span>
              <ExternalLink size={14} className="opacity-60" />
            </a>
          </div>
          <p className="text-white/60 text-xs mt-4">You will be redirected to Microsoft 365. Sign in with your church Microsoft account.</p>
        </div>
      )}

      {pastorToolsTab === 'sermons' && (
        <>
          <div className="flex justify-end">
            <button onClick={() => setEditingSermon({ id: '', title: '', scripture: '', content: '', status: 'draft', date: '' })} className="bg-gradient-to-r from-red-600 to-orange-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg shadow-red-500/25 flex items-center gap-2"><Plus size={20} />New Sermon</button>
          </div>

          {editingSermon ? (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
              <div className="flex justify-between mb-6"><h2 className="text-xl font-bold text-stone-800">{editingSermon.id ? 'Edit' : 'New'} Sermon</h2><button onClick={() => setEditingSermon(null)} className="p-2 hover:bg-stone-100 rounded-full"><X size={20} /></button></div>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium text-stone-700 mb-1">Title</label><input type="text" value={editingSermon.title} onChange={e => setEditingSermon({ ...editingSermon, title: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" placeholder="Sermon title..." /></div>
                  <div><label className="block text-sm font-medium text-stone-700 mb-1">Scripture</label><input type="text" value={editingSermon.scripture} onChange={e => setEditingSermon({ ...editingSermon, scripture: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" placeholder="John 3:16" /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium text-stone-700 mb-1">Date</label><input type="date" value={editingSermon.date} onChange={e => setEditingSermon({ ...editingSermon, date: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" /></div>
                  <div><label className="block text-sm font-medium text-stone-700 mb-1">Status</label><select value={editingSermon.status} onChange={e => setEditingSermon({ ...editingSermon, status: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"><option value="draft">Draft</option><option value="in-progress">In Progress</option><option value="completed">Completed</option></select></div>
                </div>
                <div><label className="block text-sm font-medium text-stone-700 mb-1">Notes</label><textarea value={editingSermon.content} onChange={e => setEditingSermon({ ...editingSermon, content: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none resize-none font-mono text-sm" rows={10} placeholder="Introduction:&#10;&#10;Main Points:&#10;1. &#10;2. &#10;3." /></div>
                <div className="flex gap-3">
                  <button onClick={saveSermon} className="flex-1 bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2"><Save size={18} />Save</button>
                  <button onClick={() => setEditingSermon(null)} className="px-6 py-3 border border-stone-200 text-stone-600 rounded-xl">Cancel</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{sermons.map(s => (
              <div key={s.id} onClick={() => setEditingSermon(s)} className="bg-white rounded-xl p-5 border border-stone-100 hover:border-red-200 hover:shadow-md cursor-pointer">
                <div className="flex justify-between mb-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${s.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : s.status === 'in-progress' ? 'bg-orange-100 text-orange-700' : 'bg-stone-100 text-stone-600'}`}>{s.status}</span><span className="text-xs text-stone-400">{s.date}</span></div>
                <h3 className="font-bold text-stone-800 mb-1">{s.title}</h3>
                <p className="text-sm text-red-600 font-medium mb-3">{s.scripture}</p>
                <p className="text-sm text-stone-500 line-clamp-2">{s.content.substring(0, 80)}...</p>
              </div>
            ))}</div>
          )}
        </>
      )}
    </div>
  );

  const Tasks = () => (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold text-stone-800">My Tasks</h1><p className="text-stone-500 mt-1">Stay organized</p></div>
      <div className="bg-gradient-to-r from-red-600 to-orange-600 rounded-2xl p-6 text-white">
        <div className="flex justify-between items-center">
          <div><h3 className="font-bold text-lg">Focus Timer</h3><p className="text-white/80 text-sm">Deep work mode</p></div>
          <div className="text-center"><div className="text-4xl font-bold font-mono">{String(timer.mins).padStart(2, '0')}:{String(timer.secs).padStart(2, '0')}</div>
            <div className="flex gap-2 mt-2">
              <button onClick={() => setTimer(p => ({ ...p, running: !p.running }))} className="p-2 bg-white/20 hover:bg-white/30 rounded-lg">{timer.running ? <Pause size={20} /> : <Play size={20} />}</button>
              <button onClick={() => setTimer({ mins: 25, secs: 0, running: false })} className="p-2 bg-white/20 hover:bg-white/30 rounded-lg"><RotateCcw size={20} /></button>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100 flex gap-3">
        <input type="text" value={newTask} onChange={e => setNewTask(e.target.value)} onKeyPress={e => e.key === 'Enter' && addTask()} placeholder="Add task..." className="flex-1 px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" />
        <button onClick={addTask} className="bg-gradient-to-r from-red-600 to-orange-600 text-white px-6 py-3 rounded-xl font-medium flex items-center gap-2"><Plus size={20} />Add</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {['general', 'pastoral', 'sermon', 'admin', 'outreach'].map(cat => (
          <div key={cat} className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
            <h3 className="font-bold text-stone-800 mb-4 capitalize flex items-center gap-2">
              {cat === 'general' && <CheckCircle size={20} className="text-blue-600" />}
              {cat === 'pastoral' && <Heart size={20} className="text-red-600" />}
              {cat === 'sermon' && <FileText size={20} className="text-orange-600" />}
              {cat === 'admin' && <Settings size={20} className="text-stone-600" />}
              {cat === 'outreach' && <Users size={20} className="text-emerald-600" />}
              {cat === 'general' ? 'General' : cat === 'pastoral' ? 'Pastoral Care' : cat === 'sermon' ? 'Sermon Prep' : cat === 'admin' ? 'Admin' : 'Outreach'}
            </h3>
            <div className="space-y-2">{tasks.filter(t => t.category === cat).map(t => (
              <div key={t.id} className={`flex items-center gap-3 p-3 rounded-xl ${t.completed ? 'bg-stone-50 opacity-60' : 'bg-stone-100 hover:bg-stone-200'}`}>
                <div onClick={() => toggleTask(t.id)} className={`w-5 h-5 rounded-full border-2 flex items-center justify-center cursor-pointer ${t.completed ? 'bg-emerald-500 border-emerald-500' : t.priority === 'high' ? 'border-red-400' : 'border-stone-300'}`}>{t.completed && <Check size={12} className="text-white" />}</div>
                <span onClick={() => toggleTask(t.id)} className={`flex-1 text-sm cursor-pointer ${t.completed ? 'line-through text-stone-400' : 'text-stone-700'}`}>{t.text}</span>
                {t.priority === 'high' && !t.completed && <AlertCircle size={16} className="text-red-500" />}
                {t.completed && <button onClick={() => deleteTask(t.id)} className="p-1 hover:bg-red-100 rounded-lg transition-colors"><Trash2 size={14} className="text-red-400 hover:text-red-600" /></button>}
              </div>
            ))}{tasks.filter(t => t.category === cat).length === 0 && <p className="text-sm text-stone-400 text-center py-4">No tasks</p>}</div>
          </div>
        ))}
      </div>
    </div>
  );

  const Prayer = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-stone-800">Prayer List</h1><p className="text-stone-500 mt-1">Keep them in prayer</p></div>
        <button onClick={() => setShowAddPrayer(true)} className="bg-gradient-to-r from-red-600 to-orange-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg shadow-red-500/25 flex items-center gap-2"><Plus size={20} />Add Request</button>
      </div>
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
        <h2 className="text-lg font-bold text-stone-800 mb-4 flex items-center gap-2"><Heart className="text-red-500" size={20} />Active Requests</h2>
        <div className="space-y-3">{prayerList.filter(p => !p.answered).map(p => (
          <div key={p.id} className="flex items-start gap-4 p-4 bg-gradient-to-r from-red-50 to-orange-50 rounded-xl border border-red-100">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white text-sm font-medium">{p.person.split(' ').map(n => n[0]).join('').substring(0, 2)}</div>
            <div className="flex-1"><div className="flex justify-between"><h3 className="font-semibold text-stone-800">{p.person}</h3><span className="text-xs text-stone-400">{p.date}</span></div><p className="text-sm text-stone-600 mt-1">{p.request}</p>
              <button onClick={() => markAnswered(p.id)} className="mt-3 text-xs bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-full font-medium hover:bg-emerald-200 flex items-center gap-1"><Check size={12} />Mark Answered</button>
            </div>
          </div>
        ))}</div>
      </div>
      {prayerList.filter(p => p.answered).length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <h2 className="text-lg font-bold text-stone-800 mb-4 flex items-center gap-2"><CheckCircle className="text-emerald-500" size={20} />Answered!</h2>
          <div className="space-y-3">{prayerList.filter(p => p.answered).map(p => (
            <div key={p.id} className="flex items-start gap-4 p-4 bg-emerald-50 rounded-xl border border-emerald-100">
              <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white"><Check size={20} /></div>
              <div><h3 className="font-semibold text-stone-800">{p.person}</h3><p className="text-sm text-stone-600 mt-1">{p.request}</p></div>
            </div>
          ))}</div>
        </div>
      )}
    </div>
  );

  const Visits = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-stone-800">Visit Log</h1><p className="text-stone-500 mt-1">Track pastoral visits</p></div>
        <button className="bg-gradient-to-r from-red-600 to-orange-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg shadow-red-500/25 flex items-center gap-2"><Plus size={20} />Log Visit</button>
      </div>
      <div className="bg-gradient-to-r from-red-600 to-orange-600 rounded-2xl p-6 text-white">
        <h3 className="font-bold mb-3">Quick Note</h3>
        <textarea value={quickNote} onChange={e => setQuickNote(e.target.value)} placeholder="Jot down a note..." className="w-full bg-white/20 rounded-xl p-4 text-white placeholder-white/60 outline-none resize-none" rows={3} />
        <button className="mt-3 bg-white text-red-600 px-4 py-2 rounded-lg font-medium hover:bg-white/90 flex items-center gap-2"><Save size={16} />Save</button>
      </div>
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
        <h2 className="text-lg font-bold text-stone-800 mb-4">Recent Visits</h2>
        <div className="space-y-4">{visits.map(v => (
          <div key={v.id} className="p-4 border border-stone-100 rounded-xl">
            <div className="flex justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white text-sm font-medium">{v.member.split(' ').map(n => n[0]).join('').substring(0, 2)}</div>
                <div><h3 className="font-semibold text-stone-800">{v.member}</h3><div className="flex items-center gap-2 text-sm text-stone-500"><span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-xs font-medium">{v.type}</span>{v.date}</div></div>
              </div>
              <button className="p-2 hover:bg-stone-100 rounded-lg"><Edit2 size={16} className="text-stone-400" /></button>
            </div>
            <p className="text-sm text-stone-600 bg-stone-50 p-3 rounded-lg">{v.notes}</p>
            {v.follow_up && <div className="mt-3 flex items-center gap-2 text-sm text-orange-600"><Clock size={14} />Follow-up: {v.follow_up}</div>}
          </div>
        ))}</div>
      </div>
    </div>
  );

  const Giving = () => (
    <div className="space-y-6">
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setGivingSubTab('donations')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            givingSubTab === 'donations'
              ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-lg'
              : 'bg-white text-stone-600 hover:bg-stone-50 border border-stone-200'
          }`}
        >
          <DollarSign size={18} className="inline mr-2" />
          Donations
        </button>
        <button
          onClick={() => setGivingSubTab('statements')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            givingSubTab === 'statements'
              ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-lg'
              : 'bg-white text-stone-600 hover:bg-stone-50 border border-stone-200'
          }`}
        >
          <Receipt size={18} className="inline mr-2" />
          Tax Statements
        </button>
      </div>
      {givingSubTab === 'donations' ? (
        <GivingManagement members={members} onMemberUpdate={handleMemberUpdate} />
      ) : (
        <ContributionStatement members={members} churchInfo={churchInfo} />
      )}
    </div>
  );

  const SettingsView = () => (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold text-stone-800">Settings</h1><p className="text-stone-500 mt-1">Configure MinistryHub</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <h3 className="text-lg font-bold text-stone-800 mb-4">Church Info</h3>
          <div className="space-y-4">
            <div><label className="block text-sm font-medium text-stone-700 mb-1">Name</label><input type="text" defaultValue="Grace Community Church" className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" /></div>
            <div><label className="block text-sm font-medium text-stone-700 mb-1">Address</label><input type="text" defaultValue="123 Faith Street" className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" /></div>
            <button className="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-xl font-medium">Save</button>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
          <h3 className="text-lg font-bold text-stone-800 mb-4">Users</h3>
          <div className="space-y-4">
            {[{ name: 'Pastor Williams', role: 'Senior Pastor' }, { name: 'Sarah Admin', role: 'Office Admin' }].map((u, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-stone-50 rounded-xl">
                <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white text-sm font-medium">{u.name.split(' ').map(n => n[0]).join('')}</div><div><p className="font-medium text-stone-800">{u.name}</p><p className="text-sm text-stone-500">{u.role}</p></div></div>
                <button className="p-2 hover:bg-stone-200 rounded-lg"><Edit2 size={16} className="text-stone-500" /></button>
              </div>
            ))}
            <button className="w-full py-3 border-2 border-dashed border-stone-200 rounded-xl text-stone-500 hover:border-red-400 hover:text-red-600 flex items-center justify-center gap-2"><Plus size={18} />Add User</button>
          </div>
        </div>
      </div>
    </div>
  );

  const render = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 border-4 border-red-200 border-t-red-600 rounded-full animate-spin"></div>
            <p className="text-stone-600">Loading...</p>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard': return Dashboard();
      case 'members': return Members();
      case 'events': return Events();
      case 'sermons': return canAccessSermons ? Sermons() : AccessDenied();
      case 'tasks': return Tasks();
      case 'prayer': return Prayer();
      case 'visits': return Visits();
      case 'giving': return Giving();
      case 'settings': return SettingsView();
      default: return Dashboard();
    }
  };

  const AccessDenied = () => (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <div className="w-20 h-20 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
          <Shield size={40} className="text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-stone-800 mb-2">Access Restricted</h2>
        <p className="text-stone-500 max-w-md">This section is only available to Senior Pastors and Assistant Pastors. Please contact your administrator if you need access.</p>
        <button onClick={() => setActiveTab('dashboard')} className="mt-6 px-6 py-3 bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-xl font-medium">Return to Dashboard</button>
      </div>
    </div>
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-stone-50 via-red-50/30 to-orange-50/30 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-red-200 border-t-red-600 rounded-full animate-spin"></div>
          <p className="text-stone-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 via-red-50/20 to-orange-50/20">
      <aside className="fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-stone-200 p-4 hidden lg:flex flex-col z-20">
        <div className="flex items-center gap-3 px-2 py-4 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-red-600 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/25"><Heart className="text-white" size={22} /></div>
          <div><h1 className="font-bold text-stone-800">MinistryHub</h1><p className="text-xs text-stone-400">Church Management</p></div>
        </div>
        <nav className="space-y-1 flex-1 overflow-auto">
          <Nav icon={Home} label="Dashboard" tab="dashboard" />
          <Nav icon={Users} label="Members" tab="members" />
          <Nav icon={Calendar} label="Events" tab="events" />
          {canAccessSermons && (
            <>
              <div className="pt-4 pb-2"><p className="text-xs font-semibold text-stone-400 uppercase px-4">Pastor Tools</p></div>
              <Nav icon={FileText} label="Pastor Dashboard" tab="sermons" />
            </>
          )}
          <div className="pt-4 pb-2"><p className="text-xs font-semibold text-stone-400 uppercase px-4">Ministry</p></div>
          <Nav icon={CheckCircle} label="My Tasks" tab="tasks" />
          <Nav icon={Heart} label="Prayer List" tab="prayer" />
          <Nav icon={MapPin} label="Visit Log" tab="visits" />
          <div className="pt-4 pb-2"><p className="text-xs font-semibold text-stone-400 uppercase px-4">Church</p></div>
          <Nav icon={DollarSign} label="Giving" tab="giving" />
          <Nav icon={Settings} label="Settings" tab="settings" />
        </nav>
        <div className="pt-4 border-t border-stone-100">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white font-medium">{profile?.avatar_initials || 'U'}</div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-stone-800 text-sm truncate">{profile?.full_name || 'User'}</p>
              <p className="text-xs text-stone-400">{profile ? ROLE_LABELS[profile.role] : 'Member'}</p>
            </div>
          </div>
          <button onClick={signOut} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-stone-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors">
            <LogOut size={16} />Sign Out
          </button>
        </div>
      </aside>
      <header className="lg:hidden fixed top-0 left-0 right-0 bg-white border-b border-stone-200 px-4 py-3 z-30">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3"><div className="w-9 h-9 bg-gradient-to-br from-red-600 to-orange-600 rounded-xl flex items-center justify-center"><Heart className="text-white" size={18} /></div><span className="font-bold text-stone-800">MinistryHub</span></div>
          <button onClick={() => setShowNotifications(!showNotifications)} className="p-2 hover:bg-stone-100 rounded-full relative"><Bell size={22} className="text-stone-600" /><span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" /></button>
        </div>
      </header>
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-stone-200 px-2 py-2 z-30">
        <div className="flex justify-around">
          {[
            { icon: Home, tab: 'dashboard', show: true },
            { icon: Users, tab: 'members', show: true },
            { icon: FileText, tab: 'sermons', show: canAccessSermons },
            { icon: Heart, tab: 'prayer', show: true },
            { icon: Settings, tab: 'settings', show: true }
          ].filter(item => item.show).map(({ icon: Icon, tab }) => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`p-3 rounded-xl ${activeTab === tab ? 'bg-gradient-to-r from-red-600/20 to-orange-600/20 text-red-600' : 'text-stone-400'}`}><Icon size={22} /></button>
          ))}
        </div>
      </nav>
      <main className="lg:ml-64 pt-16 lg:pt-0 pb-20 lg:pb-0 min-h-screen">
        <div className="p-4 lg:p-8">
          <div className="hidden lg:flex justify-end mb-8">
            <button onClick={() => setShowNotifications(!showNotifications)} className="p-2 hover:bg-white hover:shadow-md rounded-xl relative"><Bell size={22} className="text-stone-600" /><span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-stone-50" /></button>
          </div>
          {render()}
        </div>
      </main>
      {selectedMember && (
        <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-40 overflow-auto">
          <div className="sticky top-0 bg-white border-b border-stone-100 p-6 flex justify-between">
            <h2 className="text-lg font-bold text-stone-800">Member Details</h2>
            <div className="flex items-center gap-2">
              <button onClick={() => openMemberEditor(selectedMember)} className="p-2 hover:bg-stone-100 rounded-full" title="Edit Member">
                <Edit2 size={18} className="text-stone-600" />
              </button>
              <button onClick={() => setSelectedMember(null)} className="p-2 hover:bg-stone-100 rounded-full">
                <X size={20} />
              </button>
            </div>
          </div>
          <div className="p-6">
            <div className="text-center mb-6">
              {selectedMember.photo_url ? (
                <img src={selectedMember.photo_url} alt={selectedMember.name} className="w-24 h-24 mx-auto rounded-full object-cover border-4 border-white shadow-lg" />
              ) : (
                <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">{selectedMember.avatar}</div>
              )}
              <h3 className="mt-4 text-xl font-bold text-stone-800">{selectedMember.name}</h3>
              <span className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-medium ${selectedMember.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : selectedMember.status === 'New' ? 'bg-blue-100 text-blue-700' : 'bg-stone-100 text-stone-600'}`}>{selectedMember.status}</span>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl"><Mail size={18} className="text-stone-400" /><div><p className="text-xs text-stone-400">Email</p><p className="text-sm text-stone-700">{selectedMember.email}</p></div></div>
              {selectedMember.phone && <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl"><Phone size={18} className="text-stone-400" /><div><p className="text-xs text-stone-400">Phone</p><p className="text-sm text-stone-700">{selectedMember.phone}</p></div></div>}
              {selectedMember.birthday && <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl"><Gift size={18} className="text-stone-400" /><div><p className="text-xs text-stone-400">Birthday</p><p className="text-sm text-stone-700">{new Date(selectedMember.birthday + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p></div></div>}
              {selectedMember.member_since && <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl"><Calendar size={18} className="text-stone-400" /><div><p className="text-xs text-stone-400">Member Since</p><p className="text-sm text-stone-700">{selectedMember.member_since}</p></div></div>}
              <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-xl border border-emerald-100"><DollarSign size={18} className="text-emerald-500" /><div><p className="text-xs text-emerald-600">Total Giving</p><p className="text-lg font-bold text-emerald-700">${selectedMember.giving_total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p></div></div>
            </div>
            {(selectedMember.address_line1 || selectedMember.city) && (
              <div className="mt-4">
                <h4 className="text-sm font-semibold text-stone-700 mb-2 flex items-center gap-2"><MapPin size={14} />Address</h4>
                <div className="text-sm text-stone-600 bg-stone-50 p-3 rounded-xl">
                  {selectedMember.address_line1 && <p>{selectedMember.address_line1}</p>}
                  {selectedMember.address_line2 && <p>{selectedMember.address_line2}</p>}
                  {(selectedMember.city || selectedMember.state || selectedMember.zip_code) && (
                    <p>{[selectedMember.city, selectedMember.state].filter(Boolean).join(', ')} {selectedMember.zip_code}</p>
                  )}
                </div>
              </div>
            )}
            {selectedMember.groups.length > 0 && <div className="mt-4"><h4 className="text-sm font-semibold text-stone-700 mb-2">Groups</h4><div className="flex flex-wrap gap-2">{selectedMember.groups.map((g, i) => <span key={i} className="bg-red-100 text-red-700 px-3 py-1.5 rounded-lg text-sm font-medium">{g}</span>)}</div></div>}
            {selectedMember.notes && <div className="mt-4"><h4 className="text-sm font-semibold text-stone-700 mb-2">Notes</h4><p className="text-sm text-stone-600 bg-orange-50 p-3 rounded-xl border border-orange-100">{selectedMember.notes}</p></div>}
            <div className="mt-6 flex gap-3">
              <button onClick={() => openMemberEditor(selectedMember)} className="flex-1 bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2"><Edit2 size={18} />Edit Member</button>
              <button onClick={() => { setActiveTab('giving'); setSelectedMember(null); }} className="p-3 border border-emerald-200 text-emerald-600 hover:bg-emerald-50 rounded-xl" title="View Donations"><DollarSign size={18} /></button>
            </div>
          </div>
        </div>
      )}
      <Modal show={showAddMember} onClose={() => setShowAddMember(false)} title="Add Member">
        <div className="space-y-4">
          <div><label className="block text-sm font-medium text-stone-700 mb-1">Name *</label><input type="text" value={newMember.name} onChange={e => setNewMember({ ...newMember, name: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" placeholder="John Smith" /></div>
          <div><label className="block text-sm font-medium text-stone-700 mb-1">Email *</label><input type="email" value={newMember.email} onChange={e => setNewMember({ ...newMember, email: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" placeholder="john@email.com" /></div>
          <div><label className="block text-sm font-medium text-stone-700 mb-1">Phone</label><input type="tel" value={newMember.phone} onChange={e => setNewMember({ ...newMember, phone: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" placeholder="(555) 123-4567" /></div>
          <div><label className="block text-sm font-medium text-stone-700 mb-1">Status</label><select value={newMember.status} onChange={e => setNewMember({ ...newMember, status: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none"><option value="New">New</option><option value="Active">Active</option><option value="Inactive">Inactive</option></select></div>
          <button onClick={addMember} disabled={!newMember.name || !newMember.email} className="w-full bg-gradient-to-r from-red-600 to-orange-600 disabled:opacity-50 text-white py-3 rounded-xl font-medium">Add Member</button>
        </div>
      </Modal>
      <Modal show={showAddEvent} onClose={() => setShowAddEvent(false)} title="Add Event">
        <div className="space-y-4">
          <div><label className="block text-sm font-medium text-stone-700 mb-1">Title *</label><input type="text" value={newEvent.title} onChange={e => setNewEvent({ ...newEvent, title: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" placeholder="Sunday Service" /></div>
          <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-medium text-stone-700 mb-1">Date *</label><input type="date" value={newEvent.date} onChange={e => setNewEvent({ ...newEvent, date: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" /></div><div><label className="block text-sm font-medium text-stone-700 mb-1">Time</label><input type="time" value={newEvent.time} onChange={e => setNewEvent({ ...newEvent, time: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" /></div></div>
          <div><label className="block text-sm font-medium text-stone-700 mb-1">Location</label><input type="text" value={newEvent.location} onChange={e => setNewEvent({ ...newEvent, location: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" placeholder="Main Sanctuary" /></div>
          <button onClick={addEvent} disabled={!newEvent.title || !newEvent.date} className="w-full bg-gradient-to-r from-red-600 to-orange-600 disabled:opacity-50 text-white py-3 rounded-xl font-medium">Add Event</button>
        </div>
      </Modal>
      <Modal show={showAddPrayer} onClose={() => setShowAddPrayer(false)} title="Add Prayer Request">
        <div className="space-y-4">
          <div><label className="block text-sm font-medium text-stone-700 mb-1">Name *</label><input type="text" value={newPrayer.person} onChange={e => setNewPrayer({ ...newPrayer, person: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none" placeholder="Name" /></div>
          <div><label className="block text-sm font-medium text-stone-700 mb-1">Request *</label><textarea value={newPrayer.request} onChange={e => setNewPrayer({ ...newPrayer, request: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:border-red-400 outline-none resize-none" rows={4} placeholder="Prayer request..." /></div>
          <button onClick={addPrayer} disabled={!newPrayer.person || !newPrayer.request} className="w-full bg-gradient-to-r from-red-600 to-orange-600 disabled:opacity-50 text-white py-3 rounded-xl font-medium">Add Request</button>
        </div>
      </Modal>
      {showNotifications && <div className="fixed inset-0 z-10" onClick={() => setShowNotifications(false)} />}
      {showMemberManagement && (
        <MemberManagement
          member={editingMember}
          onClose={() => {
            setShowMemberManagement(false);
            setEditingMember(null);
          }}
          onUpdate={handleMemberUpdate}
          onDelete={handleMemberDelete}
        />
      )}
      <style>{`.line-clamp-2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}`}</style>
    </div>
  );
}
