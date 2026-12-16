/**
 * Catálogo ligero de inicio rápido (se carga en el shell principal).
 * Los catálogos extensos de CIE-10 y Vademécum viven aparte en medicalCatalogs.js
 * para que solo se descarguen al abrir el módulo de Consulta Médica.
 */

export const BACKEND_PRESETS = [
  {
    id: 'same-origin-nginx',
    label: 'Mismo Origen · Proxy Unificado NGINX (/api)',
    url: '/api',
    description: 'Recomendado: usa el proxy configurado sin bloqueos CORS ni de cookies',
  },
  {
    id: 'tailscale-proxy',
    label: 'desktop-9bjbvoa · Proxy NGINX en Tailscale',
    url: 'http://100.108.93.56:8088/api',
    description: 'Entrada unificada en Tailscale (balancea hacia 100.123.155.113:8080 y :8081)',
  },
  {
    id: 'localhost-proxy',
    label: 'desktop-9bjbvoa · Fallback Local Proxy NGINX',
    url: 'http://localhost:8088/api',
    description: 'Acceso local al proxy NGINX en puerto 8088',
  },
  {
    id: 'cachyos-inst1',
    label: 'cachyos-x8664 · Backend Laravel Instancia 1 (:8080)',
    url: 'http://100.123.155.113:8080',
    description: 'Diagnóstico directo contra la réplica 1 del backend en Tailscale',
  },
  {
    id: 'cachyos-inst2',
    label: 'cachyos-x8664 · Backend Laravel Instancia 2 (:8081)',
    url: 'http://100.123.155.113:8081',
    description: 'Diagnóstico directo contra la réplica 2 del backend en Tailscale',
  },
];

export const DEMO_STAFF = [
  {
    role: 'nurse',
    roleLabel: 'Enfermería',
    area: 'Estación de Triaje',
    name: 'Lic. Enfermería Turno',
    email: 'enfermera@medtriaje.test',
    password: 'password123',
    description: 'Admisión clínica inicial, antropometría y toma de signos vitales',
  },
  {
    role: 'nurse',
    roleLabel: 'Enfermería',
    area: 'Estación de Triaje',
    name: 'Lic. Gabriela Sánchez Torres',
    email: 'enfermera2@medtriaje.test',
    password: 'password123',
    description: 'Admisión clínica inicial, antropometría y toma de signos vitales',
  },
  {
    role: 'nurse',
    roleLabel: 'Enfermería',
    area: 'Estación de Triaje',
    name: 'Lic. Daniela Paredes Molina',
    email: 'enfermera3@medtriaje.test',
    password: 'password123',
    description: 'Admisión clínica inicial, antropometría y toma de signos vitales',
  },
  {
    role: 'reception',
    roleLabel: 'Admisión y Citas',
    area: 'Ventanilla de Consulta Externa',
    name: 'Admisión Turno',
    email: 'recepcion@medtriaje.test',
    password: 'password123',
    description: 'Asignación de turnos horarios, vinculación de triaje y reportes',
  },
  {
    role: 'reception',
    roleLabel: 'Admisión y Citas',
    area: 'Ventanilla de Consulta Externa',
    name: 'Andrea Solórzano Pérez',
    email: 'recepcion2@medtriaje.test',
    password: 'password123',
    description: 'Asignación de turnos horarios, vinculación de triaje y reportes',
  },
  {
    role: 'reception',
    roleLabel: 'Admisión y Citas',
    area: 'Ventanilla de Consulta Externa',
    name: 'Miguel Ángel Mendoza Ríos',
    email: 'recepcion3@medtriaje.test',
    password: 'password123',
    description: 'Asignación de turnos horarios, vinculación de triaje y reportes',
  },
  {
    role: 'doctor',
    roleLabel: 'Médico Tratante',
    area: 'Consultorio Medicina General',
    name: 'Dr. Carlos Mendoza',
    email: 'medico@medtriaje.test',
    password: 'password123',
    description: 'Valoración clínica MSP, diagnóstico CIE-10, receta y Formulario 002 PDF',
  },
  {
    role: 'doctor',
    roleLabel: 'Médico Tratante',
    area: 'Consultorio Medicina Interna',
    name: 'Dra. Lucía Ramírez',
    email: 'medico2@medtriaje.test',
    password: 'password123',
    description: 'Valoración clínica MSP, diagnóstico CIE-10, receta y Formulario 002 PDF',
  },
  {
    role: 'doctor',
    roleLabel: 'Médico Tratante',
    area: 'Consultorio Cardiología',
    name: 'Dr. Andrés Villacís Mora',
    email: 'medico3@medtriaje.test',
    password: 'password123',
    description: 'Valoración clínica MSP, diagnóstico CIE-10, receta y Formulario 002 PDF',
  },
  {
    role: 'doctor',
    roleLabel: 'Médico Tratante',
    area: 'Consultorio Pediatría',
    name: 'Dra. Paula Cárdenas León',
    email: 'medico4@medtriaje.test',
    password: 'password123',
    description: 'Valoración clínica MSP, diagnóstico CIE-10, receta y Formulario 002 PDF',
  },
  {
    role: 'doctor',
    roleLabel: 'Médico Tratante',
    area: 'Consultorio Traumatología',
    name: 'Dr. Ricardo Peña Herrera',
    email: 'medico5@medtriaje.test',
    password: 'password123',
    description: 'Valoración clínica MSP, diagnóstico CIE-10, receta y Formulario 002 PDF',
  },
];

export const SEEDED_PATIENTS = [
  { id: 1, cedula: '0102030405', nombres: 'María García López', edad: 34, sexo: 'Femenino', contacto: '0991234567' },
  { id: 2, cedula: '0605040302', nombres: 'Juan Pérez Martínez', edad: 45, sexo: 'Masculino', contacto: '0987654321' },
  { id: 3, cedula: '1710203040', nombres: 'Ana Torres Ruiz', edad: 28, sexo: 'Femenino', contacto: '0976543210' },
  { id: 4, cedula: '0923456781', nombres: 'Luis Fernando Castillo Vega', edad: 41, sexo: 'Masculino', contacto: '0981122334' },
  { id: 5, cedula: '1804567892', nombres: 'Sofía Elizabeth Morales Paredes', edad: 31, sexo: 'Femenino', contacto: '0995566778' },
  { id: 6, cedula: '1312345679', nombres: 'Carlos Andrés Jiménez Salazar', edad: 52, sexo: 'Masculino', contacto: '0967788990' },
  { id: 7, cedula: '1723456785', nombres: 'Valentina Nicole Herrera Suárez', edad: 24, sexo: 'Femenino', contacto: '0956677889' },
  { id: 8, cedula: '0704567893', nombres: 'Jorge Enrique Ramírez Ortiz', edad: 60, sexo: 'Masculino', contacto: '0944455667' },
];

export const SEEDED_DOCTORS = [
  { id: 1, nombres: 'Dr. Carlos Mendoza', especialidad: 'Medicina General' },
  { id: 2, nombres: 'Dra. Lucía Ramírez', especialidad: 'Medicina Interna' },
  { id: 3, nombres: 'Dr. Andrés Villacís Mora', especialidad: 'Cardiología' },
  { id: 4, nombres: 'Dra. Paula Cárdenas León', especialidad: 'Pediatría' },
  { id: 5, nombres: 'Dr. Ricardo Peña Herrera', especialidad: 'Traumatología' },
];

export const ALLOWED_APPOINTMENT_TIMES = [
  '08:00',
  '08:30',
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '14:00',
];

export function getPatientDisplay(userId) {
  const found = SEEDED_PATIENTS.find((p) => Number(p.id) === Number(userId));
  return found ? `${found.nombres} (C.I. ${found.cedula})` : `Paciente HC #${userId}`;
}

export function getDoctorDisplay(doctorId) {
  const found = SEEDED_DOCTORS.find((d) => Number(d.id) === Number(doctorId));
  return found ? `${found.nombres} · ${found.especialidad}` : `Médico #${doctorId}`;
}

export function getRoleLabel(role) {
  const map = {
    nurse: 'Enfermería',
    reception: 'Admisión / Recepción',
    doctor: 'Médico Tratante',
  };
  return map[role] || role || 'Sin turno activo';
}

export function formatClinicalDate(isoString) {
  if (!isoString) return 'Sin registro';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return String(isoString);
  return d.toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
