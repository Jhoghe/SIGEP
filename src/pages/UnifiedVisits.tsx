import React, { useState, useEffect, useMemo } from 'react';
import { 
  UserCheck, 
  Briefcase, 
  Plus, 
  Trash2, 
  X, 
  Loader2, 
  Search,
  Phone,
  Mail,
  Shield,
  Calendar,
  Clock,
  FileText,
  Eye,
  Edit2,
  ExternalLink,
  Filter,
  Download,
  CheckCircle2,
  AlertCircle,
  Info,
  ChevronRight,
  UserPlus,
  Users,
  Heart,
  History,
  Printer,
  MoreVertical,
  Check,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { db } from '../lib/firebase';
import { collection, getDocs, addDoc, query, orderBy, serverTimestamp, doc, updateDoc, where, deleteDoc } from 'firebase/firestore';
import { prisonerService } from '../services/PrisonerService';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

// --- Types for Social Visits ---
interface Visitor {
  id: string;
  name: string;
  cpf: string;
  relationship: string;
  phone: string;
  status: 'active' | 'blocked' | 'pending';
  prisoner_id: string;
  prisoner_name: string;
  photo_url?: string;
}

interface Visit {
  id: string;
  visitor_id: string;
  visitor_name: string;
  prisoner_id: string;
  prisoner_name: string;
  visit_date: string;
  entry_time: string;
  exit_time?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
  items_brought?: string;
}

interface Prisoner {
  id: string;
  name: string;
  registration_number: string;
}

// --- Types for Legal Assistance ---
interface LinkedPrisoner {
  id: string;
  name: string;
  registration_number: string;
}

interface Lawyer {
  id: string;
  name: string;
  oab: string;
  phone: string;
  email: string;
  prisoner_count: number;
  linked_prisoners?: LinkedPrisoner[];
}

interface LawyerVisit {
  id: string;
  lawyer_id: string;
  lawyer_name: string;
  lawyer_oab: string;
  prisoner_id: string;
  prisoner_name: string;
  visit_date: string;
  visit_time?: string;
  visit_type?: string;
  notes: string;
  inspector_name?: string;
  created_at?: string;
}

// --- Main Component ---
export default function UnifiedVisits() {
  const [mainTab, setMainTab] = useState<'social' | 'legal'>('social');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestão de Visitas e Assistência</h1>
          <p className="text-slate-500">Controle de visitas sociais e atendimentos jurídicos.</p>
        </div>
      </div>

      <div className="flex border-b border-slate-200 bg-white rounded-t-2xl px-4 pt-2 sticky top-0 z-30 shadow-sm">
        <button
          onClick={() => setMainTab('social')}
          className={cn(
            "flex items-center gap-2 px-6 py-4 font-bold text-sm transition-all border-b-2 -mb-[2px]",
            mainTab === 'social' 
              ? "border-blue-600 text-blue-600" 
              : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          <Users className="w-5 h-5" />
          Visitas Sociais
        </button>
        <button
          onClick={() => setMainTab('legal')}
          className={cn(
            "flex items-center gap-2 px-6 py-4 font-bold text-sm transition-all border-b-2 -mb-[2px]",
            mainTab === 'legal' 
              ? "border-blue-600 text-blue-600" 
              : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          <Briefcase className="w-5 h-5" />
          Assistência Jurídica
        </button>
      </div>

      <div className="mt-0">
        {mainTab === 'social' ? <SocialVisitsTab /> : <LegalAssistanceTab />}
      </div>
    </div>
  );
}

// --- Social Visits Tab Component ---
function SocialVisitsTab() {
  const [activeTab, setActiveTab] = useState<'today' | 'history' | 'visitors'>('today');
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [prisoners, setPrisoners] = useState<Prisoner[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    id: null as string | null,
    name: '',
    cpf: '',
    relationship: '',
    phone: '',
    prisoner_id: '',
    status: 'active' as 'active' | 'blocked' | 'pending'
  });

  const [visitFormData, setVisitFormData] = useState({
    visitor_id: '',
    prisoner_id: '',
    visit_date: new Date().toISOString().split('T')[0],
    entry_time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    notes: '',
    items_brought: ''
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [vSnap, sSnap, pData] = await Promise.all([
        getDocs(query(collection(db, 'visitors'), orderBy('name'))),
        getDocs(query(collection(db, 'visits'), orderBy('visit_date', 'desc'))),
        prisonerService.getPrisoners(1, 1000)
      ]);
      
      setVisitors(vSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any);
      setVisits(sSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any);
      setPrisoners(pData?.data as any || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleVisitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const prisoner = prisoners.find(p => p.id === formData.prisoner_id);
      const data = {
        ...formData,
        prisoner_name: prisoner?.name || '',
        updatedAt: serverTimestamp()
      };
      delete (data as any).id;

      if (isEditing && formData.id) {
        await updateDoc(doc(db, 'visitors', formData.id), data);
      } else {
        await addDoc(collection(db, 'visitors'), {
          ...data,
          createdAt: serverTimestamp()
        });
      }

      setIsModalOpen(false);
      setIsEditing(false);
      setFormData({ id: null, name: '', cpf: '', relationship: '', phone: '', prisoner_id: '', status: 'active' });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const visitor = visitors.find(v => v.id === visitFormData.visitor_id);
      const prisoner = prisoners.find(p => p.id === visitFormData.prisoner_id);

      await addDoc(collection(db, 'visits'), {
        ...visitFormData,
        visitor_name: visitor?.name || '',
        prisoner_name: prisoner?.name || '',
        type: 'Social',
        status: 'scheduled',
        createdAt: serverTimestamp()
      });

      setIsVisitModalOpen(false);
      setVisitFormData({
        visitor_id: '',
        prisoner_id: '',
        visit_date: new Date().toISOString().split('T')[0],
        entry_time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        notes: '',
        items_brought: ''
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEndVisit = async (id: string) => {
    try {
      const exit_time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      await updateDoc(doc(db, 'visits', id), {
        exit_time,
        status: 'completed',
        updatedAt: serverTimestamp()
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredVisitors = useMemo(() => {
    const searchLower = searchTerm.toLowerCase();
    return visitors.filter(v => 
      (v.name || '').toLowerCase().includes(searchLower) ||
      (v.cpf || '').includes(searchTerm) ||
      (v.prisoner_name || '').toLowerCase().includes(searchLower)
    );
  }, [visitors, searchTerm]);

  const filteredVisits = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const searchLower = searchTerm.toLowerCase();
    return visits.filter(v => {
      const matchesSearch = (v.visitor_name || '').toLowerCase().includes(searchLower) ||
                          (v.prisoner_name || '').toLowerCase().includes(searchLower);
      
      if (activeTab === 'today') {
        return matchesSearch && v.visit_date === today;
      }
      return matchesSearch;
    });
  }, [visits, searchTerm, activeTab]);

  return (
    <div className="space-y-6">
      <div className="flex border-b border-slate-200 sticky top-[64px] z-20 bg-white shadow-sm">
        <button
          onClick={() => setActiveTab('today')}
          className={cn(
            "px-6 py-3 font-bold text-sm transition-all border-b-2",
            activeTab === 'today' ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          Visitas de Hoje
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={cn(
            "px-6 py-3 font-bold text-sm transition-all border-b-2",
            activeTab === 'history' ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          Histórico de Visitas
        </button>
        <button
          onClick={() => setActiveTab('visitors')}
          className={cn(
            "px-6 py-3 font-bold text-sm transition-all border-b-2",
            activeTab === 'visitors' ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          Visitantes Cadastrados
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex gap-2">
          <button 
            onClick={() => setIsVisitModalOpen(true)}
            className="bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-all"
          >
            <Calendar className="w-5 h-5 text-blue-600" />
            Registrar Entrada
          </button>
          <button 
            onClick={() => {
              setIsEditing(false);
              setFormData({ id: null, name: '', cpf: '', relationship: '', phone: '', prisoner_id: '', status: 'active' });
              setIsModalOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition-all"
          >
            <Plus className="w-5 h-5" />
            Cadastrar Visitante
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Buscar por nome ou matrícula..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'visitors' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-sm uppercase tracking-wider font-bold">
                  <th className="px-6 py-4">Visitante</th>
                  <th className="px-6 py-4">Parentesco</th>
                  <th className="px-6 py-4">Detento Vinculado</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">Carregando...</td></tr>
                ) : filteredVisitors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                          <Users className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 whitespace-normal break-words max-w-[250px]">{v.name}</div>
                          <div className="text-xs text-slate-500">CPF: {v.cpf}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-xs font-bold uppercase tracking-wider">
                        {v.relationship}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-slate-700">{v.prisoner_name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        v.status === 'active' ? "bg-green-100 text-green-700" :
                        v.status === 'blocked' ? "bg-red-100 text-red-700" :
                        "bg-amber-100 text-amber-700"
                      )}>
                        {v.status === 'active' ? 'Ativo' : v.status === 'blocked' ? 'Bloqueado' : 'Pendente'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => {
                            setFormData({
                              id: v.id,
                              name: v.name,
                              cpf: v.cpf,
                              relationship: v.relationship,
                              phone: v.phone,
                              prisoner_id: v.prisoner_id.toString(),
                              status: v.status
                            });
                            setIsEditing(true);
                            setIsModalOpen(true);
                          }}
                          className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={async () => {
                            if (confirm('Deseja excluir este visitante?')) {
                              await deleteDoc(doc(db, 'visitors', v.id));
                              fetchData();
                            }
                          }}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-sm uppercase tracking-wider font-bold">
                  <th className="px-6 py-4">Visitante</th>
                  <th className="px-6 py-4">Detento</th>
                  <th className="px-6 py-4">Data</th>
                  <th className="px-6 py-4">Entrada/Saída</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-400">Carregando...</td></tr>
                ) : filteredVisits.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{v.visitor_name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-slate-700">{v.prisoner_name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-600">{v.visit_date}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-xs font-medium">
                        <span className="text-green-600">{v.entry_time}</span>
                        <span className="text-slate-300">→</span>
                        <span className={v.exit_time ? "text-red-600" : "text-slate-400 italic"}>
                          {v.exit_time || 'Em curso'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        v.status === 'completed' ? "bg-slate-100 text-slate-600" :
                        v.status === 'in_progress' ? "bg-blue-100 text-blue-700" :
                        "bg-amber-100 text-amber-700"
                      )}>
                        {v.status === 'completed' ? 'Concluída' : v.status === 'in_progress' ? 'Em curso' : 'Agendada'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {v.status === 'in_progress' && (
                        <button 
                          onClick={() => handleEndVisit(v.id)}
                          className="text-xs font-bold text-red-600 hover:underline"
                        >
                          Registrar Saída
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modals for Social Visits */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="text-lg font-bold text-slate-900">{isEditing ? 'Editar Visitante' : 'Novo Visitante'}</h3>
                <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-slate-500" /></button>
              </div>
              <form onSubmit={handleVisitorSubmit} className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Nome Completo *</label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">CPF *</label>
                    <input required type="text" value={formData.cpf} onChange={e => setFormData({...formData, cpf: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">Parentesco *</label>
                    <select required value={formData.relationship} onChange={e => setFormData({...formData, relationship: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                      <option value="">Selecione</option>
                      <option value="Pai/Mãe">Pai/Mãe</option>
                      <option value="Cônjuge">Cônjuge</option>
                      <option value="Filho(a)">Filho(a)</option>
                      <option value="Irmão(ã)">Irmão(ã)</option>
                      <option value="Outro">Outro</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Detento Vinculado *</label>
                  <select required value={formData.prisoner_id} onChange={e => setFormData({...formData, prisoner_id: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    <option value="">Selecione um detento</option>
                    {prisoners.map(p => <option key={p.id} value={p.id}>{p.name} ({p.registration_number})</option>)}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 text-sm font-bold hover:bg-slate-100 rounded-xl">Cancelar</button>
                  <button type="submit" className="px-6 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700">Salvar</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isVisitModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsVisitModalOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="text-lg font-bold text-slate-900">Registrar Entrada de Visitante</h3>
                <button onClick={() => setIsVisitModalOpen(false)}><X className="w-5 h-5 text-slate-500" /></button>
              </div>
              <form onSubmit={handleVisitSubmit} className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Visitante *</label>
                  <select required value={visitFormData.visitor_id} onChange={e => {
                    const visitor = visitors.find(v => v.id.toString() === e.target.value);
                    setVisitFormData({...visitFormData, visitor_id: e.target.value, prisoner_id: visitor?.prisoner_id.toString() || ''});
                  }} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    <option value="">Selecione um visitante</option>
                    {visitors.filter(v => v.status === 'active').map(v => <option key={v.id} value={v.id}>{v.name} (Vinculado a: {v.prisoner_name})</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">Data *</label>
                    <input required type="date" value={visitFormData.visit_date} onChange={e => setVisitFormData({...visitFormData, visit_date: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">Hora de Entrada *</label>
                    <input required type="time" value={visitFormData.entry_time} onChange={e => setVisitFormData({...visitFormData, entry_time: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Itens Trazidos</label>
                  <textarea value={visitFormData.items_brought} onChange={e => setVisitFormData({...visitFormData, items_brought: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[80px] text-sm" placeholder="Ex: Roupas, alimentos, produtos de higiene..." />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setIsVisitModalOpen(false)} className="px-4 py-2 text-slate-600 text-sm font-bold hover:bg-slate-100 rounded-xl">Cancelar</button>
                  <button type="submit" className="px-6 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700">Registrar Entrada</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Legal Assistance Tab Component ---
function LegalAssistanceTab() {
  const [activeTab, setActiveTab] = useState<'lawyers' | 'visits'>('lawyers');
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [visits, setVisits] = useState<LawyerVisit[]>([]);
  const [prisoners, setPrisoners] = useState<Prisoner[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedLawyer, setSelectedLawyer] = useState<Lawyer | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [visitFilters, setVisitFilters] = useState({
    date: '',
    lawyer: '',
    prisoner: ''
  });

  const [formData, setFormData] = useState({
    id: null as string | null,
    name: '',
    oab: '',
    phone: '',
    email: '',
    prisoner_ids: [] as string[]
  });

  const [visitFormData, setVisitFormData] = useState({
    lawyer_id: '',
    prisoner_id: '',
    visit_date: new Date().toISOString().split('T')[0],
    visit_time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    visit_type: 'Atendimento Jurídico',
    notes: ''
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [lSnap, pData, vSnap] = await Promise.all([
        getDocs(query(collection(db, 'lawyers'), orderBy('name'))),
        prisonerService.getPrisoners(1, 1000),
        getDocs(query(collection(db, 'visits'), where('type', '==', 'Jurídica'), orderBy('visit_date', 'desc')))
      ]);
      
      const allPrisoners = pData?.data as any || [];
      setPrisoners(allPrisoners);
      
      setLawyers(lSnap.docs.map(doc => {
        const data = doc.data();
        const linked_prisoners = (data.prisoner_ids || []).map((id: string) => {
          const p = allPrisoners.find((pr: any) => pr.id === id);
          return p ? { id: p.id, name: p.name, registration_number: p.registration_number } : null;
        }).filter(Boolean);

        return { 
          id: doc.id, 
          ...data,
          linked_prisoners
        };
      }) as any);

      setVisits(vSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const maskOAB = (value: string) => {
    const cleanValue = value.replace(/[^0-9A-Za-z]/g, '');
    if (cleanValue.length <= 6) return cleanValue;
    const number = cleanValue.slice(0, 6);
    const uf = cleanValue.slice(6, 8).toUpperCase();
    return `${number}/${uf}`;
  };

  const maskPhone = (value: string) => {
    const cleanValue = value.replace(/\D/g, '');
    if (cleanValue.length <= 2) return cleanValue;
    if (cleanValue.length <= 7) return `(${cleanValue.slice(0, 2)}) ${cleanValue.slice(2)}`;
    return `(${cleanValue.slice(0, 2)}) ${cleanValue.slice(2, 7)}-${cleanValue.slice(7, 11)}`;
  };

  const generateReceipt = (visit: LawyerVisit) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Comprovante de Visita Jurídica', 105, 20, { align: 'center' });
    doc.setFontSize(10);
    doc.text('Sistema de Gestão Prisional - Módulo Jurídico', 105, 28, { align: 'center' });
    doc.line(20, 35, 190, 35);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Dados do Advogado:', 20, 45);
    doc.setFont('helvetica', 'normal');
    doc.text(`Nome: ${visit.lawyer_name}`, 20, 52);
    doc.text(`OAB: ${visit.lawyer_oab}`, 20, 59);
    doc.setFont('helvetica', 'bold');
    doc.text('Dados do Detento:', 20, 75);
    doc.setFont('helvetica', 'normal');
    doc.text(`Nome: ${visit.prisoner_name}`, 20, 82);
    doc.setFont('helvetica', 'bold');
    doc.text('Detalhes da Visita:', 20, 98);
    doc.setFont('helvetica', 'normal');
    doc.text(`Data: ${visit.visit_date}`, 20, 105);
    doc.text(`Horário: ${visit.visit_time || '-'}`, 20, 112);
    doc.text(`Tipo: ${visit.visit_type || 'Atendimento Jurídico'}`, 20, 119);
    if (visit.notes) {
      doc.setFont('helvetica', 'bold');
      doc.text('Observações:', 20, 135);
      doc.setFont('helvetica', 'normal');
      const splitNotes = doc.splitTextToSize(visit.notes, 170);
      doc.text(splitNotes, 20, 142);
    }
    doc.line(20, 240, 190, 240);
    doc.setFontSize(10);
    doc.text(`Registrado por: ${visit.inspector_name || 'Administrador'}`, 20, 250);
    doc.text(`Data do Registro: ${visit.created_at ? new Date(visit.created_at).toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR')}`, 20, 257);
    doc.save(`comprovante_visita_${visit.id}.pdf`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        updatedAt: serverTimestamp()
      };
      delete (data as any).id;

      if (isEditing && formData.id) {
        await updateDoc(doc(db, 'lawyers', formData.id.toString()), data);
      } else {
        await addDoc(collection(db, 'lawyers'), {
          ...data,
          createdAt: serverTimestamp()
        });
      }
      
      setIsModalOpen(false);
      setIsEditing(false);
      setFormData({ id: null, name: '', oab: '', phone: '', email: '', prisoner_ids: [] });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    if (visitFormData.visit_date > today) {
      console.error('Não é possível registrar visitas em datas futuras.');
      return;
    }
    try {
      const lawyer = lawyers.find(l => l.id === visitFormData.lawyer_id);
      const prisoner = prisoners.find(p => p.id === visitFormData.prisoner_id);

      await addDoc(collection(db, 'visits'), {
        ...visitFormData,
        lawyer_name: lawyer?.name || '',
        lawyer_oab: lawyer?.oab || '',
        prisoner_name: prisoner?.name || '',
        type: 'Jurídica',
        status: 'scheduled',
        createdAt: serverTimestamp()
      });

      setIsVisitModalOpen(false);
      setVisitFormData({
        lawyer_id: '',
        prisoner_id: '',
        visit_date: new Date().toISOString().split('T')[0],
        visit_time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        visit_type: 'Atendimento Jurídico',
        notes: ''
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredLawyers = useMemo(() => {
    const searchLower = searchTerm.toLowerCase();
    return lawyers.filter(l => 
      (l.name || '').toLowerCase().includes(searchLower) ||
      (l.oab || '').toLowerCase().includes(searchLower) ||
      (l.phone || '').includes(searchTerm) ||
      l.linked_prisoners?.some(p => (p.name || '').toLowerCase().includes(searchLower))
    );
  }, [lawyers, searchTerm]);

  const filteredVisits = useMemo(() => {
    const searchLower = searchTerm.toLowerCase();
    return visits.filter(v => {
      const matchesSearch = 
        (v.lawyer_name || '').toLowerCase().includes(searchLower) ||
        (v.prisoner_name || '').toLowerCase().includes(searchLower) ||
        (v.lawyer_oab || '').toLowerCase().includes(searchLower);
      const matchesDate = !visitFilters.date || v.visit_date === visitFilters.date;
      return matchesSearch && matchesDate;
    });
  }, [visits, searchTerm, visitFilters]);

  return (
    <div className="space-y-6">
      <div className="flex border-b border-slate-200 sticky top-[64px] z-20 bg-white shadow-sm">
        <button onClick={() => setActiveTab('lawyers')} className={cn("px-6 py-3 font-bold text-sm transition-all border-b-2", activeTab === 'lawyers' ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700")}>Advogados Cadastrados</button>
        <button onClick={() => setActiveTab('visits')} className={cn("px-6 py-3 font-bold text-sm transition-all border-b-2", activeTab === 'visits' ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700")}>Histórico de Visitas</button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex gap-2">
          <button onClick={() => setIsVisitModalOpen(true)} className="bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-all">
            <Calendar className="w-5 h-5 text-blue-600" />
            Registrar Visita Jurídica
          </button>
          <button onClick={() => { setIsEditing(false); setFormData({ id: null, name: '', oab: '', phone: '', email: '', prisoner_ids: [] }); setIsModalOpen(true); }} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition-all">
            <Plus className="w-5 h-5" />
            Cadastrar Advogado
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input type="text" placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none shadow-sm" />
            </div>
            {activeTab === 'visits' && (
              <div className="flex gap-2 items-center">
                <Filter className="w-4 h-4 text-slate-400" />
                <input type="date" value={visitFilters.date} onChange={e => setVisitFilters({...visitFilters, date: e.target.value})} className="text-xs outline-none bg-white border border-slate-200 rounded px-2 py-1" />
                <button onClick={() => setVisitFilters({ date: '', lawyer: '', prisoner: '' })} className="text-xs text-blue-600 font-bold hover:underline">Limpar</button>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'lawyers' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-sm uppercase tracking-wider font-bold">
                  <th className="px-6 py-4">Advogado</th>
                  <th className="px-6 py-4">OAB</th>
                  <th className="px-6 py-4">Contato</th>
                  <th className="px-6 py-4">Detentos</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">Carregando...</td></tr>
                ) : filteredLawyers.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xs shrink-0">{l.name.charAt(0)}</div>
                        <span className="font-bold text-slate-900 whitespace-normal break-words max-w-[250px]">{l.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4"><span className="px-2 py-1 bg-slate-100 rounded text-xs font-bold text-slate-600">OAB {l.oab}</span></td>
                    <td className="px-6 py-4 text-sm text-slate-600">{l.phone}<br/>{l.email}</td>
                    <td className="px-6 py-4">
                      <button onClick={() => { setSelectedLawyer(l); setIsDetailsModalOpen(true); }} className="text-sm font-bold text-blue-600 hover:underline">{l.prisoner_count || 0} detentos</button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => { setSelectedLawyer(l); setIsDetailsModalOpen(true); }}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Ver Detalhes"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => { setFormData({ id: l.id, name: l.name, oab: l.oab, phone: l.phone, email: l.email, prisoner_ids: l.linked_prisoners?.map(p => p.id.toString()) || [] }); setIsEditing(true); setIsModalOpen(true); }}
                          className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={async () => { if (confirm('Excluir advogado?')) { await deleteDoc(doc(db, 'lawyers', l.id)); fetchData(); } }}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-sm uppercase tracking-wider font-bold">
                  <th className="px-6 py-4">Advogado</th>
                  <th className="px-6 py-4">Detento</th>
                  <th className="px-6 py-4">Data/Hora</th>
                  <th className="px-6 py-4">Tipo</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">Carregando...</td></tr>
                ) : filteredVisits.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4"><div><div className="font-bold text-slate-900">{v.lawyer_name}</div><div className="text-xs text-slate-500">OAB {v.lawyer_oab}</div></div></td>
                    <td className="px-6 py-4"><div className="text-sm font-bold text-blue-600">{v.prisoner_name}</div></td>
                    <td className="px-6 py-4 text-sm text-slate-700">{v.visit_date} {v.visit_time}</td>
                    <td className="px-6 py-4"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-700">{v.visit_type}</span></td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => generateReceipt(v)} className="p-2 text-slate-400 hover:text-blue-600"><Download className="w-5 h-5" /></button>
                        <button onClick={async () => { if (confirm('Excluir visita?')) { await deleteDoc(doc(db, 'visits', v.id)); fetchData(); } }} className="p-2 text-slate-400 hover:text-red-600"><Trash2 className="w-5 h-5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modals for Legal Assistance (Simplified for brevity in creation, but complete in logic) */}
      <AnimatePresence>
        {isVisitModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsVisitModalOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="text-lg font-bold text-slate-900">Registrar Visita Jurídica</h3>
                <button onClick={() => setIsVisitModalOpen(false)}><X className="w-5 h-5 text-slate-500" /></button>
              </div>
              <form onSubmit={handleVisitSubmit} className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Advogado *</label>
                  <select required value={visitFormData.lawyer_id} onChange={e => setVisitFormData({...visitFormData, lawyer_id: e.target.value, prisoner_id: ''})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    <option value="">Selecione</option>
                    {lawyers.map(l => <option key={l.id} value={l.id}>{l.name} (OAB {l.oab})</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Detento *</label>
                  <select required value={visitFormData.prisoner_id} onChange={e => setVisitFormData({...visitFormData, prisoner_id: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    <option value="">Selecione</option>
                    {(() => {
                      const selectedLawyer = lawyers.find(l => l.id.toString() === visitFormData.lawyer_id);
                      const availablePrisoners = (selectedLawyer && selectedLawyer.linked_prisoners && selectedLawyer.linked_prisoners.length > 0) 
                        ? selectedLawyer.linked_prisoners 
                        : prisoners;
                      return availablePrisoners.map(p => <option key={p.id} value={p.id}>{p.name} ({p.registration_number})</option>);
                    })()}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">Data *</label>
                    <input required type="date" value={visitFormData.visit_date} onChange={e => setVisitFormData({...visitFormData, visit_date: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">Hora *</label>
                    <input type="time" value={visitFormData.visit_time} onChange={e => setVisitFormData({...visitFormData, visit_time: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Observações</label>
                  <textarea value={visitFormData.notes} onChange={e => setVisitFormData({...visitFormData, notes: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[80px] text-sm" />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setIsVisitModalOpen(false)} className="px-4 py-2 text-slate-600 text-sm font-bold hover:bg-slate-100 rounded-xl">Cancelar</button>
                  <button type="submit" className="px-6 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700">Registrar</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="text-lg font-bold text-slate-900">{isEditing ? 'Editar Advogado' : 'Novo Advogado'}</h3>
                <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-slate-500" /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Nome Completo *</label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">OAB *</label>
                    <input required type="text" value={formData.oab} onChange={e => setFormData({...formData, oab: maskOAB(e.target.value)})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700">Telefone *</label>
                    <input required type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: maskPhone(e.target.value)})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">E-mail</label>
                  <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 text-sm font-bold hover:bg-slate-100 rounded-xl">Cancelar</button>
                  <button type="submit" className="px-6 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700">Salvar</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isDetailsModalOpen && selectedLawyer && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsDetailsModalOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">{selectedLawyer.name.charAt(0)}</div>
                  <div><h3 className="text-lg font-bold text-slate-900">{selectedLawyer.name}</h3><p className="text-xs text-slate-500">OAB {selectedLawyer.oab}</p></div>
                </div>
                <button onClick={() => setIsDetailsModalOpen(false)}><X className="w-5 h-5 text-slate-500" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div><span className="text-[10px] uppercase font-bold text-slate-400">Telefone</span><div className="font-medium">{selectedLawyer.phone}</div></div>
                  <div><span className="text-[10px] uppercase font-bold text-slate-400">E-mail</span><div className="font-medium">{selectedLawyer.email}</div></div>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2">Detentos Atendidos</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedLawyer.linked_prisoners?.map(p => (
                      <div key={p.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="text-xs font-bold text-slate-800">{p.name}</div>
                        <div className="text-[10px] text-slate-500">Matrícula: {p.registration_number}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button onClick={() => setIsDetailsModalOpen(false)} className="px-6 py-2 bg-slate-200 text-slate-700 text-sm font-bold rounded-xl">Fechar</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
