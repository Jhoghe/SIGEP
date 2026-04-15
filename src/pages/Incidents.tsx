import React, { useState, useEffect } from 'react';
import { 
  AlertCircle, 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  ShieldAlert, 
  X, 
  Loader2, 
  Trash2, 
  Edit2, 
  MapPin, 
  Users, 
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Info,
  MoreHorizontal,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { incidentService, Incident } from '../services/IncidentService';
import { prisonerService } from '../services/PrisonerService';

export default function Incidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [prisoners, setPrisoners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'security' as Incident['type'],
    severity: 'medium' as Incident['severity'],
    date: new Date().toISOString().split('T')[0],
    time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    location: '',
    involved_parties: [] as string[],
    status: 'Aberto' as Incident['status']
  });

  const fetchIncidents = async () => {
    setLoading(true);
    try {
      const data = await incidentService.getAll();
      setIncidents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPrisoners = async () => {
    try {
      const data = await prisonerService.getAll();
      setPrisoners(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchIncidents();
    fetchPrisoners();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const incidentData = {
        ...formData,
        inspector_id: user.id || user.uid,
        inspector_name: user.name || 'Sistema'
      };

      if (editingIncident?.id) {
        await incidentService.update(editingIncident.id, incidentData);
      } else {
        await incidentService.create(incidentData);
      }

      setIsModalOpen(false);
      setEditingIncident(null);
      resetForm();
      fetchIncidents();
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'security',
      severity: 'medium',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      location: '',
      involved_parties: [],
      status: 'Aberto'
    });
  };

  const handleEdit = (incident: Incident) => {
    setEditingIncident(incident);
    setFormData({
      title: incident.title,
      description: incident.description,
      type: incident.type,
      severity: incident.severity,
      date: incident.date,
      time: incident.time || '',
      location: incident.location || '',
      involved_parties: incident.involved_parties || [],
      status: incident.status || 'Aberto'
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir esta ocorrência?')) {
      try {
        await incidentService.delete(id);
        fetchIncidents();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const filteredIncidents = incidents.filter(incident => {
    const matchesSearch = 
      (incident.title?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (incident.description?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (incident.location?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    const matchesSeverity = filterSeverity === 'all' || incident.severity === filterSeverity;
    const matchesStatus = filterStatus === 'all' || incident.status === filterStatus;

    return matchesSearch && matchesSeverity && matchesStatus;
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'medium': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'low': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolvido': return 'bg-emerald-100 text-emerald-700';
      case 'Em Andamento': return 'bg-blue-100 text-blue-700';
      case 'Aberto': return 'bg-red-100 text-red-700';
      case 'Arquivado': return 'bg-slate-100 text-slate-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Registro de Ocorrências</h1>
          <p className="text-slate-500">Log de eventos e incidentes de segurança da unidade.</p>
        </div>
        <button 
          onClick={() => {
            resetForm();
            setEditingIncident(null);
            setIsModalOpen(true);
          }}
          className="bg-red-600 text-white px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
        >
          <ShieldAlert className="w-5 h-5" />
          Nova Ocorrência
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Buscar por título, descrição ou local..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
          />
        </div>
        <div className="flex gap-2">
          <select 
            value={filterSeverity}
            onChange={e => setFilterSeverity(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">Todas Gravidades</option>
            <option value="critical">Crítica</option>
            <option value="high">Alta</option>
            <option value="medium">Média</option>
            <option value="low">Baixa</option>
          </select>
          <select 
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">Todos Status</option>
            <option value="Aberto">Aberto</option>
            <option value="Em Andamento">Em Andamento</option>
            <option value="Resolvido">Resolvido</option>
            <option value="Arquivado">Arquivado</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="py-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-600 mb-2" />
            <span className="text-slate-400">Carregando ocorrências...</span>
          </div>
        ) : filteredIncidents.length === 0 ? (
          <div className="py-12 text-center text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200">
            Nenhuma ocorrência encontrada.
          </div>
        ) : (
          filteredIncidents.map((incident, idx) => (
            <motion.div
              key={incident.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-200 transition-all group"
            >
              <div className="flex flex-col md:flex-row gap-5">
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border",
                  getSeverityColor(incident.severity)
                )}>
                  {incident.severity === 'critical' || incident.severity === 'high' ? (
                    <AlertTriangle className="w-6 h-6" />
                  ) : (
                    <AlertCircle className="w-6 h-6" />
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-lg">{incident.title}</h3>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      getStatusColor(incident.status || 'Aberto')
                    )}>
                      {incident.status || 'Aberto'}
                    </span>
                  </div>
                  
                  <p className="text-slate-600 text-sm line-clamp-2">{incident.description}</p>
                  
                  <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(incident.date).toLocaleDateString('pt-BR')} {incident.time}
                    </div>
                    {incident.location && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        {incident.location}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {incident.inspector_name}
                    </div>
                  </div>
                </div>

                <div className="flex md:flex-col justify-end gap-2 shrink-0">
                  <button 
                    onClick={() => {
                      setSelectedIncident(incident);
                      setIsDetailModalOpen(true);
                    }}
                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                    title="Ver Detalhes"
                  >
                    <Eye className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => handleEdit(incident)}
                    className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                    title="Editar"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => handleDelete(incident.id!)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    title="Excluir"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Modal Nova/Editar Ocorrência */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 text-red-600 rounded-xl flex items-center justify-center">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {editingIncident ? 'Editar Ocorrência' : 'Registrar Ocorrência'}
                    </h3>
                    <p className="text-xs text-slate-500">Preencha os detalhes do incidente de segurança.</p>
                  </div>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-sm font-bold text-slate-700">Título da Ocorrência *</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Ex: Tentativa de Fuga, Conflito entre Detentos, etc."
                      value={formData.title}
                      onChange={e => setFormData({...formData, title: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-sm transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700">Gravidade *</label>
                    <select 
                      required
                      value={formData.severity}
                      onChange={e => setFormData({...formData, severity: e.target.value as any})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-sm transition-all"
                    >
                      <option value="low">Baixa</option>
                      <option value="medium">Média</option>
                      <option value="high">Alta</option>
                      <option value="critical">Crítica</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700">Status *</label>
                    <select 
                      required
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value as any})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-sm transition-all"
                    >
                      <option value="Aberto">Aberto</option>
                      <option value="Em Andamento">Em Andamento</option>
                      <option value="Resolvido">Resolvido</option>
                      <option value="Arquivado">Arquivado</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700">Data *</label>
                    <input 
                      required
                      type="date"
                      value={formData.date}
                      onChange={e => setFormData({...formData, date: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-sm transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700">Hora</label>
                    <input 
                      type="time"
                      value={formData.time}
                      onChange={e => setFormData({...formData, time: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-sm transition-all"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-sm font-bold text-slate-700">Localização</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="text" 
                        placeholder="Ex: Pavilhão A, Cela 102, Pátio de Banho de Sol"
                        value={formData.location}
                        onChange={e => setFormData({...formData, location: e.target.value})}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-sm transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-sm font-bold text-slate-700">Envolvidos (Detentos)</label>
                    <div className="relative">
                      <Users className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <select 
                        multiple
                        value={formData.involved_parties}
                        onChange={e => {
                          const values = Array.from(e.target.selectedOptions, option => option.value);
                          setFormData({...formData, involved_parties: values});
                        }}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-sm min-h-[100px] transition-all"
                      >
                        {prisoners.map(p => (
                          <option key={p.id} value={p.name}>{p.name} ({p.registration_number})</option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-400 mt-1">Mantenha Ctrl pressionado para selecionar múltiplos.</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-sm font-bold text-slate-700">Descrição Detalhada *</label>
                    <textarea 
                      required
                      value={formData.description}
                      onChange={e => setFormData({...formData, description: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none min-h-[120px] text-sm transition-all"
                      placeholder="Descreva detalhadamente o ocorrido, ações tomadas e observações relevantes..."
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-6 py-2.5 text-slate-600 text-sm font-bold hover:bg-slate-100 rounded-xl transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="px-8 py-2.5 bg-red-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-red-600/20 hover:bg-red-700 transition-all"
                  >
                    {editingIncident ? 'Salvar Alterações' : 'Registrar Ocorrência'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Detalhes da Ocorrência */}
      <AnimatePresence>
        {isDetailModalOpen && selectedIncident && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDetailModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className={cn(
                "p-8 text-white relative overflow-hidden",
                selectedIncident.severity === 'critical' ? "bg-red-600" :
                selectedIncident.severity === 'high' ? "bg-orange-600" :
                selectedIncident.severity === 'medium' ? "bg-amber-600" : "bg-blue-600"
              )}>
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <ShieldAlert size={120} />
                </div>
                
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-bold uppercase tracking-widest">
                      Ocorrência #{selectedIncident.id?.substring(0, 8)}
                    </span>
                    <button onClick={() => setIsDetailModalOpen(false)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <div>
                    <h2 className="text-3xl font-black tracking-tight">{selectedIncident.title}</h2>
                    <div className="flex items-center gap-4 mt-2 text-white/80 text-sm">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        {new Date(selectedIncident.date).toLocaleDateString('pt-BR')}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {selectedIncident.time}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" />
                        {selectedIncident.location || 'Local não informado'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-8">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status Atual</p>
                    <div className={cn(
                      "inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-bold",
                      getStatusColor(selectedIncident.status || 'Aberto')
                    )}>
                      {selectedIncident.status === 'Resolvido' ? <CheckCircle2 className="w-4 h-4" /> : 
                       selectedIncident.status === 'Em Andamento' ? <Clock className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                      {selectedIncident.status || 'Aberto'}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gravidade</p>
                    <div className={cn(
                      "inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-bold capitalize",
                      getSeverityColor(selectedIncident.severity)
                    )}>
                      {selectedIncident.severity}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Descrição do Evento</p>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-slate-700 leading-relaxed">
                    {selectedIncident.description}
                  </div>
                </div>

                {selectedIncident.involved_parties && selectedIncident.involved_parties.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Partes Envolvidas</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedIncident.involved_parties.map((party, i) => (
                        <span key={i} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-2">
                          <Users className="w-3.5 h-3.5" />
                          {party}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-6 border-t border-slate-100 flex items-center justify-between text-slate-400">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500">
                      <ShieldAlert className="w-4 h-4" />
                    </div>
                    <div className="text-xs">
                      <p className="font-bold text-slate-600">{selectedIncident.inspector_name}</p>
                      <p>Inspetor Responsável</p>
                    </div>
                  </div>
                  <div className="text-right text-[10px]">
                    <p>Registrado em:</p>
                    <p className="font-bold">{selectedIncident.created_at?.toDate ? selectedIncident.created_at.toDate().toLocaleString() : 'Recentemente'}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
