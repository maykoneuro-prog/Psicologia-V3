import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, UserRole, UserStatus, School } from '../types';
import { Search, Filter, ShieldCheck, ShieldX, School as SchoolIcon, Loader2, Mail, Calendar, User, ChevronRight, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Professionals() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'ALL'>('PENDENTE');
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const userList = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
      setUsers(userList);
      setLoading(false);
    });

    const fetchSchools = async () => {
      const sSnapshot = await getDocs(collection(db, 'schools'));
      setSchools(sSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as School)));
    };
    fetchSchools();

    return unsubscribe;
  }, []);

  const handleUpdate = async (uid: string, data: Partial<UserProfile>) => {
    try {
      await updateDoc(doc(db, 'users', uid), {
        ...data,
        updatedAt: serverTimestamp(),
      });
      setEditingUser(null);
    } catch (error) {
      console.error('Error updating user:', error);
      alert('Erro ao atualizar usuário.');
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    if (a.status === 'PENDENTE' && b.status !== 'PENDENTE') return -1;
    if (a.status !== 'PENDENTE' && b.status === 'PENDENTE') return 1;
    return 0;
  });

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Gestão de Profissionais</h1>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Aprovação de acesso e definição de perfis</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Pendentes', value: users.filter(u => u.status === 'PENDENTE').length, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Ativos', value: users.filter(u => u.status === 'APROVADO').length, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Psicólogos', value: users.filter(u => u.role === 'PSICOLOGO').length, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'AEE / Sec', value: users.filter(u => u.role === 'AEE' || u.role === 'SECRETARIA').length, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((stat, idx) => (
          <div key={idx} className={`${stat.bg} p-6 rounded-3xl border border-white/50 shadow-sm flex items-center justify-between`}>
            <div>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">{stat.label}</p>
              <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
            </div>
            <div className={`w-10 h-10 rounded-2xl bg-white/50 flex items-center justify-center`}>
              <User className={`w-5 h-5 ${stat.color}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 p-8">
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            <input
              type="text"
              placeholder="Buscar por nome ou e-mail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
          <div className="flex gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
            {(['PENDENTE', 'APROVADO', 'NEGADO', 'ALL'] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${
                  statusFilter === s ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {s === 'ALL' ? 'Todos' : s}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Carregando usuários...</p>
          </div>
        ) : sortedUsers.length === 0 ? (
          <div className="text-center py-20 px-6">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-slate-900 font-bold mb-2">Nenhum profissional encontrado</h3>
            <p className="text-slate-400 text-sm max-w-xs mx-auto">Tente ajustar seus filtros de busca ou status.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {sortedUsers.map(user => (
              <motion.div
                layout
                key={user.uid}
                className={`p-6 rounded-[2rem] border transition-all ${
                  user.status === 'PENDENTE' ? 'bg-amber-50/30 border-amber-200' : 'bg-white border-slate-100'
                }`}
              >
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-slate-200 overflow-hidden shadow-inner">
                      {user.photoURL ? (
                        <img src={user.photoURL} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 font-black text-xs">
                          {user.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 leading-tight">{user.name}</h3>
                      <p className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-1">
                        <Mail className="w-3 h-3" />
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${
                    user.status === 'APROVADO' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                    user.status === 'NEGADO' ? 'bg-red-50 text-red-600 border-red-100' :
                    'bg-amber-100 text-amber-700 border-amber-200 animate-pulse'
                  }`}>
                    {user.status}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6 text-[10px]">
                  <div className="space-y-1">
                    <p className="font-black text-slate-400 uppercase tracking-widest">Perfil</p>
                    <div className="flex items-center gap-2">
                      <select 
                        value={user.role}
                        onChange={(e) => handleUpdate(user.uid, { role: e.target.value as UserRole })}
                        className="bg-slate-100 border-none rounded-lg px-2 py-1 font-bold text-slate-700 focus:ring-1 focus:ring-blue-500 transition-all outline-none"
                      >
                        <option value="PSICOLOGO">Psicólogo</option>
                        <option value="AEE">AEE</option>
                        <option value="SECRETARIA">Secretaria</option>
                        <option value="ADMIN">Administrador</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="font-black text-slate-400 uppercase tracking-widest">Escolas</p>
                    <button 
                      onClick={() => setEditingUser(user)}
                      className="text-blue-600 font-bold hover:underline"
                    >
                      {user.schoolIds.length} {user.schoolIds.length === 1 ? 'Unidade' : 'Unidades'}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  {user.status === 'PENDENTE' || user.status === 'NEGADO' ? (
                    <button
                      onClick={() => handleUpdate(user.uid, { status: 'APROVADO' })}
                      className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Aprovar Acesso
                    </button>
                  ) : null}
                  {user.status === 'PENDENTE' || user.status === 'APROVADO' ? (
                    <button
                      onClick={() => handleUpdate(user.uid, { status: 'NEGADO' })}
                      className="flex-1 py-3 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                    >
                      <ShieldX className="w-4 h-4" />
                      Negar Acesso
                    </button>
                  ) : null}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="max-w-xl w-full bg-white rounded-[3rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8 pb-0 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">Definir Escolas</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase mt-1 tracking-widest">{editingUser.name}</p>
                </div>
                <button 
                  onClick={() => setEditingUser(null)}
                  className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"
                >
                  <ShieldX className="w-5 h-5" />
                </button>
              </div>

              <div className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {schools.map(school => {
                    const isSelected = editingUser.schoolIds.includes(school.id);
                    return (
                      <button
                        key={school.id}
                        onClick={() => {
                          const newIds = isSelected 
                            ? editingUser.schoolIds.filter(id => id !== school.id)
                            : [...editingUser.schoolIds, school.id];
                          setEditingUser({ ...editingUser, schoolIds: newIds });
                        }}
                        className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                          isSelected 
                            ? 'bg-blue-50 border-blue-200 text-blue-700' 
                            : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-400'}`}>
                          <SchoolIcon className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] font-bold uppercase leading-tight">{school.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-10 flex gap-3">
                  <button
                    onClick={() => setEditingUser(null)}
                    className="flex-1 py-4 bg-slate-100 text-slate-500 font-bold rounded-2xl text-[10px] uppercase tracking-widest hover:bg-slate-200"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => handleUpdate(editingUser.uid, { schoolIds: editingUser.schoolIds })}
                    className="flex-1 py-4 bg-blue-600 text-white font-black rounded-2xl text-[10px] uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all"
                  >
                    Salvar Permissões
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
