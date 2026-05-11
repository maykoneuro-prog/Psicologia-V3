import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy, where, writeBatch, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Student, School } from '../types';
import { Search, Plus, Filter, FileUp, Eye, Trash2, School as SchoolIcon, X, Loader2, AlertCircle, Download, MessageCircle, User, File, Trash, Camera, Upload, ExternalLink, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { motion, AnimatePresence } from 'motion/react';

import { useAuth } from '../context/AuthContext';

export default function Students() {
  const { profile } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [importProgress, setImportProgress] = useState<{ current: number, total: number } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{ type: 'single' | 'all', id?: string } | null>(null);
  const [newStudent, setNewStudent] = useState({
    name: '',
    cpf: '',
    matricula: '',
    schoolId: '',
    grade: '',
    shift: 'MATUTINO' as Student['shift'],
    parents: '',
    whatsapp: '',
    photoURL: ''
  });

  useEffect(() => {
    if (!profile) return;
    const schoolIds = profile.schoolIds || [];
    const isAdmin = profile.role === 'ADMIN';

    const getStudentsQuery = () => {
      const collRef = collection(db, 'students');
      if (isAdmin) return query(collRef, orderBy('name', 'asc'));
      if (schoolIds.length === 0) return null;
      return query(collRef, where('schoolId', 'in', schoolIds));
    };

    const qStudents = getStudentsQuery();
    const unsubStudents = qStudents ? onSnapshot(qStudents, 
      (snap) => {
        let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Student));
        if (!isAdmin) list = list.sort((a, b) => a.name.localeCompare(b.name));
        setStudents(list);
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'students');
        setLoading(false);
      }
    ) : (() => setLoading(false));

    const qSchools = query(collection(db, 'schools'), orderBy('name', 'asc'));
    const unsubSchools = onSnapshot(qSchools, 
      (snap) => {
        setSchools(snap.docs.map(d => ({ id: d.id, ...d.data() } as School)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'schools')
    );

    return () => {
      unsubStudents();
      unsubSchools();
    };
  }, [profile]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await addDoc(collection(db, 'students'), {
        ...newStudent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setShowModal(false);
      setNewStudent({
        name: '',
        cpf: '',
        matricula: '',
        schoolId: '',
        grade: '',
        shift: 'MATUTINO',
        parents: '',
        whatsapp: '',
        photoURL: ''
      });
    } catch (err: any) {
      setError('Erro ao cadastrar aluno. Verifique se todos os campos estão corretos.');
      handleFirestoreError(err, OperationType.CREATE, 'students');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setSubmitting(true);
    setError(null);
    try {
      const studentRef = doc(db, 'students', selectedStudent.id);
      await updateDoc(studentRef, {
        ...selectedStudent,
        updatedAt: serverTimestamp()
      });
      setIsEditing(false);
      alert('Dados atualizados com sucesso!');
    } catch (err: any) {
      setError('Erro ao atualizar aluno.');
      handleFirestoreError(err, OperationType.UPDATE, 'students');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    setShowDeleteConfirm({ type: 'single', id });
  };

  const confirmDelete = async () => {
    if (!showDeleteConfirm) return;
    
    setSubmitting(true);
    try {
      if (showDeleteConfirm.type === 'single' && showDeleteConfirm.id) {
        await deleteDoc(doc(db, 'students', showDeleteConfirm.id));
        if (selectedStudent?.id === showDeleteConfirm.id) setShowDetailsModal(false);
      } else if (showDeleteConfirm.type === 'all') {
        const total = students.length;
        setImportProgress({ current: 0, total });
        
        const batchSize = 400;
        for (let i = 0; i < students.length; i += batchSize) {
          const batch = writeBatch(db);
          const chunk = students.slice(i, i + batchSize);
          chunk.forEach(s => {
            batch.delete(doc(db, 'students', s.id));
          });
          await batch.commit();
          setImportProgress(prev => prev ? { ...prev, current: i + chunk.length } : null);
        }
        alert('Base de alunos limpa com sucesso!');
        setImportProgress(null);
      }
      setShowDeleteConfirm(null);
    } catch (err: any) {
      console.error(err);
      setError('Erro ao excluir registro(s). Verifique suas permissões.');
      handleFirestoreError(err, OperationType.DELETE, 'students');
    } finally {
      setSubmitting(false);
    }
  };

  const openWhatsApp = (phone: string) => {
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone) {
      alert('Número de WhatsApp não cadastrado!');
      return;
    }
    window.open(`https://wa.me/55${cleanPhone}`, '_blank');
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedStudent) return;
    
    // In a real app, you would upload to Firebase Storage
    // Here we'll use a Base64 preview for demo purposes as per platform constraints
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const base64 = evt.target?.result as string;
      setSelectedStudent({ ...selectedStudent, photoURL: base64 });
      try {
        await updateDoc(doc(db, 'students', selectedStudent.id), {
          photoURL: base64,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        console.error(err);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedStudent) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const base64 = evt.target?.result as string;
      const newDoc = {
        name: file.name,
        url: base64,
        date: new Date()
      };
      
      const updatedDocs = [...(selectedStudent.documents || []), newDoc];
      setSelectedStudent({ ...selectedStudent, documents: updatedDocs });
      
      try {
        await updateDoc(doc(db, 'students', selectedStudent.id), {
          documents: updatedDocs,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        console.error(err);
      }
    };
    reader.readAsDataURL(file);
  };

  const downloadTemplate = () => {
    // Exact headers from the user request image + necessary student identification fields
    const headers = [
      'MATRICULA', 
      'ALUNO', 
      'CPF', 
      'FILIACAO',
      'ESCOLA', 
      'ANO', 
      'CODTURMA', 
      'NOME TURMA', 
      'CODCURSO', 
      'NOMEHABILITACAO', 
      'TURNO'
    ];
    
    const sampleData = [
      [
        '2024001', 
        'JOÃO DA SILVA SAURO', 
        '123.456.789-01', 
        'MARIA DA SILVA SAURO',
        'SESI BENFICA', 
        '2024', 
        'T001', 
        '1º ANO A', 
        'C001', 
        'ENSINO FUNDAMENTAL', 
        'MANHÃ'
      ]
    ];
    
    // Generate XLSX instead of CSV for better compatibility with target format
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Alunos");
    XLSX.writeFile(wb, "modelo_importacao_alunos_sesi.xlsx");
  };

  const handleDeleteAllStudents = () => {
    setShowDeleteConfirm({ type: 'all' });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws) as any[];
        
        if (data.length === 0) return;

        setLoading(true);
        setImportProgress({ current: 0, total: data.length });

        const mapShift = (shift: string): Student['shift'] => {
          const s = String(shift || '').toUpperCase();
          if (s.includes('MANHÃ') || s.includes('MATUTINO')) return 'MATUTINO';
          if (s.includes('TARDE') || s.includes('VESPERTINO')) return 'VESPERTINO';
          if (s.includes('NOITE') || s.includes('NOTURNO')) return 'NOTURNO';
          if (s.includes('INTEGRAL')) return 'INTEGRAL';
          return 'MATUTINO';
        };

        const batchSize = 400;
        for (let i = 0; i < data.length; i += batchSize) {
          const batch = writeBatch(db);
          const chunk = data.slice(i, i + batchSize);
          
          chunk.forEach(row => {
            const studentRef = doc(collection(db, 'students'));
            
            const getVal = (possibleKeys: string[], exact = true) => {
              // Priority is important! Find the keys in the order provided in possibleKeys
              for (const pk of possibleKeys) {
                const foundKey = Object.keys(row).find(k => {
                  const normalizedK = k.trim().toUpperCase();
                  const normalizedPK = pk.toUpperCase();
                  return exact ? normalizedK === normalizedPK : normalizedK.includes(normalizedPK);
                });
                if (foundKey) return row[foundKey];
              }
              return '';
            };

            // Improved priority for student name
            const studentData = {
              name: String(
                getVal(['NOME ALUNO', 'NOME_ALUNO', 'ESTUDANTE', 'NOME DO ALUNO', 'NOME COMPLETO', 'ALUNO']) || 
                getVal(['NOME'], true) || 
                'Sem Nome'
              ).trim(),
              cpf: String(getVal(['CPF']) || '').trim(),
              matricula: String(getVal(['MATRICULA', 'CODALUNO', 'CÓDIGO']) || '').trim(),
              schoolName: String(getVal(['ESCOLA', 'UNIDADE', 'NOME ESCOLA']) || '').trim(),
              academicYear: String(getVal(['ANO', 'ANO LETIVO']) || '').trim(),
              classCode: String(getVal(['CODTURMA', 'COD_TURMA']) || '').trim(),
              className: String(getVal(['NOME TURMA', 'TURMA', 'NOME_TURMA']) || '').trim(),
              courseCode: String(getVal(['CODCURSO', 'COD_CUR_NOME', 'COD_CURSO']) || '').trim(),
              courseName: String(getVal(['NOMEHABILITACAO', 'CURSO', 'NOME CURSO']) || '').trim(),
              grade: String(getVal(['SÉRIE', 'SERIE', 'GRAU']) || '').trim() || String(getVal(['NOME TURMA'])).split('-')[0].trim(),
              shift: mapShift(getVal(['TURNO'])),
              parents: String(getVal(['FILIACAO', 'PAI', 'MAE', 'NOME PAI', 'NOME MAE', 'PAIS']) || '').trim(),
              schoolId: schools.find(s => s.name.toUpperCase() === String(getVal(['ESCOLA', 'UNIDADE'])).toUpperCase())?.id || schools[0]?.id || '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            };

            // If we clearly picked a class name as a student name, and there's another column that might be the name
            if ((studentData.name.includes('-') || studentData.name.includes('Ensino')) && studentData.name === studentData.className) {
              const alternativeName = row['ESTUDANTE'] || row['NOME ALUNO'] || row['NOME'];
              if (alternativeName && alternativeName !== studentData.name) {
                studentData.name = alternativeName;
              }
            }

            batch.set(studentRef, studentData);
          });

          await batch.commit();
          setImportProgress(prev => prev ? { ...prev, current: Math.min(i + batchSize, data.length) } : null);
        }

        setError(null);
        alert('Importação concluída com sucesso!');
      } catch (err: any) {
        console.error("Import error:", err);
        setError('Erro na importação. Verifique o formato do arquivo.');
        handleFirestoreError(err, OperationType.WRITE, 'students');
      } finally {
        setLoading(false);
        setImportProgress(null);
        e.target.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  const filteredStudents = students.filter(s => 
    (s.name || '').toLowerCase().includes(search.toLowerCase()) || 
    (s.cpf || '').includes(search) ||
    (s.matricula || '').includes(search) ||
    (s.schoolName || '').toLowerCase().includes(search.toLowerCase())
  );

  if (importProgress) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-6 p-8">
        <div className="w-full max-w-md bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${(importProgress.current / importProgress.total) * 100}%` }}
            className="h-full bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.3)]"
          />
        </div>
        <div className="text-center space-y-2">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Processando Importação</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            {importProgress.current} de {importProgress.total} alunos processados...
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            <Loader2 className="w-3 h-3 text-blue-600 animate-spin" />
            <span className="text-[9px] font-bold text-blue-700 uppercase tracking-widest">Salvando no banco de dados</span>
          </div>
        </div>
      </div>
    );
  }

  if (loading && students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Carregando dados dos alunos...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Gestão de Alunos</h1>
          <p className="text-xs text-slate-400 font-medium tracking-tight">Cadastro e consulta de base de alunos da rede SESI.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={downloadTemplate}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600 hover:bg-slate-200 transition-all shadow-sm uppercase tracking-widest"
          >
            <Download className="w-3.5 h-3.5" />
            Modelo
          </button>
          <label className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer uppercase tracking-widest shadow-sm">
            <FileUp className="w-3.5 h-3.5" />
            Importar Excel
            <input type="file" className="hidden" accept=".xlsx, .xls" onChange={handleFileUpload} />
          </label>
          {profile?.role === 'ADMIN' && students.length > 0 && (
            <button 
              onClick={handleDeleteAllStudents}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-100 rounded-lg text-[10px] font-bold hover:bg-red-100 transition-all shadow-sm uppercase tracking-widest"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpar Base
            </button>
          )}
          <button 
            onClick={() => {
              setNewStudent({
                name: '',
                cpf: '',
                matricula: '',
                schoolId: '',
                grade: '',
                shift: 'MATUTINO',
                parents: '',
                whatsapp: '',
                photoURL: ''
              });
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-lg text-[10px] font-bold hover:bg-blue-800 transition-all shadow-sm uppercase tracking-widest"
          >
            <Plus className="w-3.5 h-3.5" />
            Cadastrar Aluno
          </button>
        </div>
      </header>

      <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input 
            type="text" 
            placeholder="Filtro rápido por nome ou CPF..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50/50 rounded-lg border-none focus:ring-1 focus:ring-blue-500/20 outline-none transition-all text-xs font-medium text-slate-700"
          />
        </div>
        <button className="flex items-center justify-center gap-2 px-6 py-2.5 bg-slate-50 text-slate-500 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-slate-100 transition-all">
          <Filter className="w-4 h-4" />
          Filtros Avançados
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden min-h-[400px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Aluno</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Unidade Escolar</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Série / Turno</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredStudents.map((student) => (
              <tr key={student.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-50 text-blue-700 rounded-lg flex items-center justify-center text-[11px] font-bold border border-blue-100 shadow-sm group-hover:scale-110 transition-transform">
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800 leading-none mb-1">
                        {student.name} 
                        <span className="ml-2 text-[10px] font-medium text-slate-400">({student.className || student.grade})</span>
                      </p>
                      <div className="flex items-center gap-2">
                        <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-tight">{student.cpf || 'SEM CPF'}</p>
                        {student.matricula && (
                          <>
                            <span className="w-1 h-1 bg-slate-200 rounded-full" />
                            <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-tight">MAT: {student.matricula}</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <SchoolIcon className="w-3.5 h-3.5 text-slate-300" />
                    <span className="text-xs font-medium text-slate-600">
                      {schools.find(s => s.id === student.schoolId)?.name || 'N/A'}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 text-center">
                  <div className="flex flex-col items-start gap-1">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-black rounded uppercase tracking-wider">
                      {student.grade} - {student.shift}
                    </span>
                    {student.academicYear && (
                      <span className="text-[8px] font-bold text-slate-300 uppercase tracking-widest pl-2">ANO: {student.academicYear}</span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => {
                        setSelectedStudent(student);
                        setShowDetailsModal(true);
                        setIsEditing(false);
                      }}
                      className="p-1.5 text-slate-300 hover:text-blue-700 hover:bg-blue-50 rounded transition-all"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => student.whatsapp && openWhatsApp(student.whatsapp)}
                      disabled={!student.whatsapp}
                      className={`p-1.5 rounded transition-all ${student.whatsapp ? 'text-emerald-500 hover:bg-emerald-50' : 'text-slate-200'}`}
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDeleteStudent(student.id)}
                      className="p-1.5 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredStudents.length === 0 && !loading && (
          <div className="py-20 text-center">
            <p className="text-xs text-slate-400 italic">Nenhum aluno encontrado para os critérios de busca.</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white w-full max-w-xl rounded-xl overflow-hidden shadow-2xl"
          >
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Cadastrar Novo Aluno</h2>
              <button onClick={() => setShowModal(false)} className="p-2 text-slate-400 hover:text-slate-600 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleAddStudent} className="p-8 space-y-6">
              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-600 text-xs font-bold uppercase tracking-tight">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Nome Completo</label>
                  <input 
                    required 
                    value={newStudent.name} 
                    onChange={e => setNewStudent({...newStudent, name: e.target.value})} 
                    placeholder="Nome completo do aluno"
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">CPF</label>
                  <input 
                    value={newStudent.cpf} 
                    onChange={e => setNewStudent({...newStudent, cpf: e.target.value})} 
                    placeholder="000.000.000-00"
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Matrícula</label>
                  <input 
                    value={newStudent.matricula} 
                    onChange={e => setNewStudent({...newStudent, matricula: e.target.value})} 
                    placeholder="Código da Matrícula"
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Unidade Escolar</label>
                  <select 
                    required 
                    value={newStudent.schoolId} 
                    onChange={e => setNewStudent({...newStudent, schoolId: e.target.value})} 
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium"
                  >
                    <option value="">Selecionar unidade...</option>
                    {schools.filter(s => profile?.role === 'ADMIN' || profile?.schoolIds.includes(s.id)).map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Série / Turma</label>
                  <input 
                    required 
                    value={newStudent.grade} 
                    onChange={e => setNewStudent({...newStudent, grade: e.target.value})} 
                    placeholder="Ex: 5º Ano A"
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Turno</label>
                  <select 
                    value={newStudent.shift} 
                    onChange={e => setNewStudent({...newStudent, shift: e.target.value as any})} 
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium"
                  >
                    <option value="MATUTINO">Matutino</option>
                    <option value="VESPERTINO">Vespertino</option>
                    <option value="NOTURNO">Noturno</option>
                    <option value="INTEGRAL">Integral</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">WhatsApp</label>
                  <input 
                    value={newStudent.whatsapp} 
                    onChange={e => setNewStudent({...newStudent, whatsapp: e.target.value})} 
                    placeholder="(00) 00000-0000"
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
                  />
                </div>
              </div>
              
              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="flex-1 py-3 text-slate-500 text-[10px] font-bold hover:bg-slate-50 rounded-lg transition-all uppercase tracking-widest"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={submitting}
                  className="flex-1 py-3 bg-blue-700 text-white text-[10px] font-bold rounded-lg shadow-sm hover:bg-blue-800 transition-all uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
                  {submitting ? 'SALVANDO...' : 'SALVAR ALUNO'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      {/* Details Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl p-10 text-center"
            >
              <div className="w-20 h-20 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <AlertTriangle className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight mb-4">
                {showDeleteConfirm.type === 'all' ? 'Limpar Toda a Base?' : 'Excluir Aluno?'}
              </h3>
              <p className="text-sm font-medium text-slate-400 leading-relaxed mb-8">
                {showDeleteConfirm.type === 'all' 
                  ? 'Você está prestes a apagar TODOS os alunos cadastrados. Esta ação não poderá ser desfeita.' 
                  : 'Tem certeza que deseja excluir permanentemente os dados deste aluno?'}
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={confirmDelete}
                  disabled={submitting}
                  className="w-full py-4 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
                  Confirmar Exclusão
                </button>
                <button 
                  onClick={() => setShowDeleteConfirm(null)}
                  className="w-full py-4 bg-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-slate-200 transition-all"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showDetailsModal && selectedStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest">Perfil do Aluno</h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ID: {selectedStudent.matricula || selectedStudent.id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setIsEditing(!isEditing)} 
                    className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${isEditing ? 'bg-slate-100 text-slate-600' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}
                  >
                    {isEditing ? 'Cancelar Edição' : 'Editar Dados'}
                  </button>
                  <button onClick={() => setShowDetailsModal(false)} className="p-2 text-slate-400 hover:text-slate-600 transition-colors"><X className="w-5 h-5" /></button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column: Photo & Quick Info */}
                  <div className="space-y-6">
                    <div className="relative group">
                      <div className="aspect-[3/4] rounded-2xl bg-slate-100 overflow-hidden border-4 border-white shadow-soft relative">
                        {selectedStudent.photoURL ? (
                          <img src={selectedStudent.photoURL} alt={selectedStudent.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
                            <User className="w-16 h-16 opacity-20" />
                            <span className="text-[10px] font-bold mt-2 uppercase tracking-widest">Sem Foto</span>
                          </div>
                        )}
                        <label className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                          <Camera className="w-8 h-8 text-white" />
                          <input type="file" className="hidden" accept="image/*" onChange={handlePhotoChange} />
                        </label>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <button 
                        onClick={() => selectedStudent.whatsapp && openWhatsApp(selectedStudent.whatsapp)}
                        className="w-full flex items-center justify-center gap-3 py-3 bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-md active:scale-95"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Contato WhatsApp
                      </button>
                      <Link 
                        to={`/agenda`}
                        className="w-full flex items-center justify-center gap-3 py-3 bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-900 transition-all shadow-md"
                      >
                        Agendar Atendimento
                      </Link>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-xl space-y-4">
                      <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200 pb-2">Documentos e Laudos</h4>
                      <div className="space-y-2">
                        {selectedStudent.documents?.map((document, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-100 group/doc">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <File className="w-3 h-3 text-blue-500 shrink-0" />
                              <span className="text-[9px] font-bold text-slate-600 truncate">{document.name}</span>
                            </div>
                            <div className="flex items-center gap-1 opacity-0 group-hover/doc:opacity-100 transition-opacity">
                              <a href={document.url} download={document.name} className="p-1 text-slate-400 hover:text-blue-600"><Download className="w-3 h-3" /></a>
                              <button 
                                onClick={() => {
                                  const updated = selectedStudent.documents?.filter((_, i) => i !== idx);
                                  setSelectedStudent({...selectedStudent, documents: updated});
                                  updateDoc(doc(db, 'students', selectedStudent.id), { documents: updated });
                                }}
                                className="p-1 text-slate-400 hover:text-red-600"
                              >
                                <Trash className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                        <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-slate-200 rounded-xl text-[9px] font-bold text-slate-400 uppercase tracking-widest hover:border-blue-300 hover:text-blue-500 transition-all cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Anexar Laudo
                          <input type="file" className="hidden" onChange={handleAddDocument} />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Middle and Right Column: Data Form */}
                  <div className="lg:col-span-2">
                    <form onSubmit={handleUpdateStudent} className="space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nome Completo</label>
                          {isEditing ? (
                            <input 
                              value={selectedStudent.name} 
                              onChange={e => setSelectedStudent({...selectedStudent, name: e.target.value})}
                              className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-xs font-bold" 
                            />
                          ) : (
                            <p className="text-sm font-black text-slate-800">{selectedStudent.name}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">CPF</label>
                          {isEditing ? (
                            <input 
                              value={selectedStudent.cpf} 
                              onChange={e => setSelectedStudent({...selectedStudent, cpf: e.target.value})}
                              className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-xs font-bold" 
                            />
                          ) : (
                            <p className="text-xs font-bold text-slate-600">{selectedStudent.cpf || 'Não informado'}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">WhatsApp / Contato</label>
                          {isEditing ? (
                            <input 
                              value={selectedStudent.whatsapp || ''} 
                              onChange={e => setSelectedStudent({...selectedStudent, whatsapp: e.target.value})}
                              placeholder="(00) 00000-0000"
                              className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-xs font-bold" 
                            />
                          ) : (
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-bold text-slate-600">{selectedStudent.whatsapp || 'Não informado'}</p>
                              {selectedStudent.whatsapp && <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />}
                            </div>
                          )}
                        </div>

                        <div className="md:col-span-2 bg-slate-50/50 p-6 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Unidade Escolar</label>
                            <p className="text-xs font-bold text-slate-700">{selectedStudent.schoolName || schools.find(s => s.id === selectedStudent.schoolId)?.name || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Ano Acadêmico</label>
                            <p className="text-xs font-bold text-slate-700">{selectedStudent.academicYear || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Turma</label>
                            <p className="text-xs font-bold text-slate-700">{selectedStudent.className || selectedStudent.grade}</p>
                          </div>
                          <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Turno</label>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-black rounded uppercase tracking-wider">{selectedStudent.shift}</span>
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Curso / Habilitação</label>
                          <p className="text-xs font-bold text-slate-600 italic">
                            {selectedStudent.courseName || 'Informação do curso não disponível.'}
                            {selectedStudent.courseCode && <span className="ml-2 text-[10px] font-bold text-slate-300">({selectedStudent.courseCode})</span>}
                          </p>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Filiação / Responsáveis</label>
                          {isEditing ? (
                            <textarea 
                              value={selectedStudent.parents} 
                              onChange={e => setSelectedStudent({...selectedStudent, parents: e.target.value})}
                              rows={2}
                              className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-xs font-bold resize-none" 
                            />
                          ) : (
                            <p className="text-xs font-bold text-slate-600">{selectedStudent.parents}</p>
                          )}
                        </div>
                      </div>

                      {isEditing && (
                        <div className="pt-4 flex gap-4">
                          <button 
                            type="submit" 
                            disabled={submitting}
                            className="flex-1 py-3 bg-blue-700 text-white text-[10px] font-black rounded-xl shadow-lg hover:bg-blue-800 transition-all uppercase tracking-widest flex items-center justify-center gap-2"
                          >
                            {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
                            Salvar Alterações
                          </button>
                        </div>
                      )}
                    </form>

                    <div className="mt-12 p-6 border border-red-100 bg-red-50/30 rounded-2xl">
                      <h4 className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-4">Zona de Perigo</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-4">A exclusão de um aluno remove permanentemente todos os registros vinculados a ele.</p>
                      <button 
                        onClick={() => handleDeleteStudent(selectedStudent.id)}
                        className="px-6 py-2 bg-white border border-red-200 text-red-600 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all"
                      >
                        Excluir Aluno do Sistema
                      </button>
                    </div>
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
