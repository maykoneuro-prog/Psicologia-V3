export type UserRole = 'ADMIN' | 'PSICOLOGO' | 'AEE' | 'SECRETARIA';
export type UserStatus = 'PENDENTE' | 'APROVADO' | 'NEGADO';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  photoURL?: string;
  role: UserRole;
  status: UserStatus;
  schoolIds: string[];
  createdAt: any;
  updatedAt: any;
}

export interface School {
  id: string;
  name: string;
  cnpj: string;
  whatsapp: string;
  createdAt: any;
}

export interface Student {
  id: string;
  name: string;
  cpf: string;
  matricula?: string;
  schoolId: string;
  schoolName?: string;
  grade: string;
  shift: 'MATUTINO' | 'VESPERTINO' | 'NOTURNO' | 'INTEGRAL';
  parents: string;
  history?: string;
  whatsapp?: string;
  photoURL?: string;
  documents?: { name: string; url: string; date: any }[];
  academicYear?: string;
  classCode?: string;
  className?: string;
  courseCode?: string;
  courseName?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Appointment {
  id: string;
  studentId: string;
  studentName?: string;
  psychologistId?: string;
  psychologistName?: string;
  schoolId: string;
  date: any;
  status: 'PENDENTE' | 'APROVADO' | 'REALIZADO' | 'CANCELADO';
  type: 'INDIVIDUAL' | 'GRUPO';
  requestedBy: string;
  createdAt: any;
  updatedAt: any;
}

export interface MedicalRecord {
  id: string;
  studentId: string;
  schoolId: string;
  psychologistId: string;
  appointmentId: string;
  type: 'ESCUTA' | 'EVOLUCAO' | 'ENCAMINHAMENTO' | 'DECLARACAO' | 'GRUPO' | 'PEDAGOGICO';
  content: string;
  aiSummary?: string;
  isPrivate: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface Report {
  id: string;
  text: string;
  criticality: 'BAIXO' | 'MEDIO' | 'ALTO';
  schoolId: string;
  isAnonymous: boolean;
  reporterName?: string;
  status: 'PENDENTE' | 'EM_ANALISE' | 'RESOLVIDA';
  createdAt: any;
}
