import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  History,
  Pill,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  SEEDED_PATIENTS,
  formatClinicalDate,
  getPatientDisplay,
  getRoleLabel,
} from '../data/catalogs';
import {
  CHRONIC_CONDITIONS,
  CIE10_CATALOG,
  DIAGNOSIS_TYPES,
  FAMILY_HISTORY_CONDITIONS,
  MEDICATIONS_CATALOG,
  ROS_SYSTEMS,
  checkFirstPersonAnamnesis,
} from '../data/medicalCatalogs';
import { apiDownloadPdf, apiRequest } from '../services/api';
import AlertBanner from '../components/AlertBanner';
import PageHeader from '../components/ui/PageHeader';

function getStatusBadge(status) {
  if (status === 'completed') {
    return {
      label: 'Atendida',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    };
  }
  return {
    label: 'En espera',
    cls: 'bg-sky-50 text-sky-800 border-sky-200',
  };
}

export default function DoctorPage() {
  const { isAuthenticated, role, doctorId } = useAuth();

  const [activeTab, setActiveTab] = useState('agenda'); // 'agenda' | 'attend' | 'history'

  // 1. Agenda del día (GET /api/doctor/appointments)
  const [appointments, setAppointments] = useState([]);
  const [loadingAgenda, setLoadingAgenda] = useState(false);
  const [agendaError, setAgendaError] = useState(null);

  // 2. Formulario de atención clínica (POST /api/doctor/appointments/{id}/complete)
  const [selectedApptId, setSelectedApptId] = useState('');
  const [anamnesis, setAnamnesis] = useState('');
  const [physicalExam, setPhysicalExam] = useState('');

  const [diagnoses, setDiagnoses] = useState([
    { cie10_code: 'R51', diagnosis_type: 'presuntivo_ingreso', is_primary: true },
  ]);
  const [cieSearch, setCieSearch] = useState('');
  const [remoteCie10, setRemoteCie10] = useState([]);

  const [antHta, setAntHta] = useState(false);
  const [antHtaYears, setAntHtaYears] = useState('');
  const [antHtaTreatment, setAntHtaTreatment] = useState(false);
  const [antHtaMedication, setAntHtaMedication] = useState('');

  const [antDm, setAntDm] = useState(false);
  const [antDmYears, setAntDmYears] = useState('');
  const [antDmTreatment, setAntDmTreatment] = useState(false);
  const [antDmMedication, setAntDmMedication] = useState('');

  const [antChronic, setAntChronic] = useState([]);
  const [antChronicOther, setAntChronicOther] = useState('');
  const [antObservations, setAntObservations] = useState('');

  const [antFamily, setAntFamily] = useState({});
  const [antFamilyOther, setAntFamilyOther] = useState('');
  const [ros, setRos] = useState({});
  const [rosNotes, setRosNotes] = useState('');

  const [prescriptions, setPrescriptions] = useState([]);
  const [medSearch, setMedSearch] = useState('');
  const [remoteMedications, setRemoteMedications] = useState([]);

  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState(null);
  const [completedResponse, setCompletedResponse] = useState(null);

  // 3. Historial clínico (GET /api/patients/{user_id}/history)
  const [historyPatientId, setHistoryPatientId] = useState('1');
  const [historyList, setHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  // 4. Visor / descarga de PDF Formulario 002 (GET /api/doctor/pdf/{appointment})
  const [pdfLoadingId, setPdfLoadingId] = useState(null);
  const [pdfError, setPdfError] = useState(null);
  const [pdfModal, setPdfModal] = useState(null); // { appointmentId, objectUrl, requestId }

  const fetchAgenda = useCallback(async () => {
    setLoadingAgenda(true);
    setAgendaError(null);
    try {
      const res = await apiRequest('/api/doctor/appointments');
      const data = Array.isArray(res.payload?.data) ? res.payload.data : [];
      setAppointments(data);
      const firstScheduled = data.find((a) => a.status === 'scheduled');
      if (firstScheduled) {
        setSelectedApptId((prev) => prev || String(firstScheduled.id));
      }
    } catch (err) {
      setAgendaError(err);
    } finally {
      setLoadingAgenda(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && role === 'doctor') {
      fetchAgenda();
    }
  }, [isAuthenticated, role, fetchAgenda]);

  useEffect(() => {
    return () => {
      if (pdfModal?.objectUrl) {
        URL.revokeObjectURL(pdfModal.objectUrl);
      }
    };
  }, [pdfModal]);

  const firstPersonWarning = useMemo(() => checkFirstPersonAnamnesis(anamnesis), [anamnesis]);

  const selectedAppointmentObj = useMemo(
    () => appointments.find((a) => String(a.id) === String(selectedApptId)) || null,
    [appointments, selectedApptId]
  );

  // Consulta en vivo opcional contra el catálogo remoto en MySQL (void) vía backend Laravel
  useEffect(() => {
    const q = cieSearch.trim();
    if (q.length < 2) {
      setRemoteCie10([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/triage/doctor/cie10?q=${encodeURIComponent(q)}`);
        if (Array.isArray(res.payload)) {
          setRemoteCie10(res.payload);
        }
      } catch {
        setRemoteCie10([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [cieSearch]);

  useEffect(() => {
    const q = medSearch.trim();
    if (q.length < 2) {
      setRemoteMedications([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/triage/doctor/medications?q=${encodeURIComponent(q)}`);
        if (Array.isArray(res.payload)) {
          setRemoteMedications(res.payload);
        }
      } catch {
        setRemoteMedications([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [medSearch]);

  const filteredCie10 = useMemo(() => {
    const q = cieSearch.trim().toLowerCase();
    if (!q) return CIE10_CATALOG;
    const localMatches = CIE10_CATALOG.filter(
      (c) => c.code.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
    const merged = new Map();
    [...remoteCie10, ...localMatches].forEach((item) => {
      if (item?.code) merged.set(item.code, item);
    });
    return Array.from(merged.values());
  }, [cieSearch, remoteCie10]);

  const filteredMedications = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    if (!q) return MEDICATIONS_CATALOG.slice(0, 8);
    const localMatches = MEDICATIONS_CATALOG.filter(
      (m) =>
        m.generic_name.toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q) ||
        m.form.toLowerCase().includes(q)
    );
    const combined = [...remoteMedications, ...localMatches];
    const seen = new Set();
    const unique = [];
    for (const m of combined) {
      const key = `${m.generic_name}|${m.concentration}|${m.form}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(m);
      }
      if (unique.length >= 12) break;
    }
    return unique;
  }, [medSearch, remoteMedications]);

  const agendaStats = useMemo(() => {
    const total = appointments.length;
    const pending = appointments.filter((a) => a.status === 'scheduled').length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    return { total, pending, completed };
  }, [appointments]);

  const startAttendAppointment = (appt) => {
    setSelectedApptId(String(appt.id));
    setCompleteError(null);
    setCompletedResponse(null);
    setActiveTab('attend');
  };

  const fetchPatientHistory = async (explicitUserId) => {
    const targetId = explicitUserId || historyPatientId;
    if (!targetId) return;
    setLoadingHistory(true);
    setHistoryError(null);
    try {
      const res = await apiRequest(`/api/patients/${encodeURIComponent(targetId)}/history`);
      setHistoryList(Array.isArray(res.payload?.data) ? res.payload.data : []);
    } catch (err) {
      setHistoryList([]);
      setHistoryError(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const openPatientHistory = async (userId) => {
    setHistoryPatientId(String(userId));
    setActiveTab('history');
    await fetchPatientHistory(userId);
  };

  const handleOpenPdf = async (appointmentId, downloadOnly = false) => {
    setPdfLoadingId(appointmentId);
    setPdfError(null);
    try {
      const { blob, requestId } = await apiDownloadPdf(`/api/doctor/pdf/${appointmentId}`);
      const objectUrl = URL.createObjectURL(blob);

      if (downloadOnly) {
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = `formulario002_cita_${appointmentId}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
      } else {
        if (pdfModal?.objectUrl) URL.revokeObjectURL(pdfModal.objectUrl);
        setPdfModal({ appointmentId, objectUrl, requestId });
      }
    } catch (err) {
      setPdfError(err);
    } finally {
      setPdfLoadingId(null);
    }
  };

  // Gestión de diagnósticos
  const addDiagnosis = () => {
    if (diagnoses.length >= 10) return;
    setDiagnoses((prev) => [
      ...prev,
      { cie10_code: 'I10', diagnosis_type: 'presuntivo_ingreso', is_primary: false },
    ]);
  };

  const updateDiagnosis = (index, patch) => {
    setDiagnoses((prev) =>
      prev.map((item, idx) => {
        if (patch.is_primary) {
          return { ...item, ...(idx === index ? patch : { is_primary: false }) };
        }
        return idx === index ? { ...item, ...patch } : item;
      })
    );
  };

  const removeDiagnosis = (index) => {
    if (diagnoses.length <= 1) return;
    setDiagnoses((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (!next.some((d) => d.is_primary) && next.length > 0) {
        next[0].is_primary = true;
      }
      return next;
    });
  };

  // Gestión de recetas
  const addPrescriptionFromCatalog = (med) => {
    if (prescriptions.length >= 20) return;
    setPrescriptions((prev) => [
      ...prev,
      {
        generic_name: med.generic_name,
        concentration: med.concentration,
        form: med.form,
        quantity: 10,
        indications: 'Tomar 1 cada 8 horas por 5 días después de las comidas.',
      },
    ]);
  };

  const addBlankPrescription = () => {
    if (prescriptions.length >= 20) return;
    setPrescriptions((prev) => [
      ...prev,
      { generic_name: '', concentration: '', form: 'Tableta', quantity: 10, indications: '' },
    ]);
  };

  const updatePrescription = (index, patch) => {
    setPrescriptions((prev) => prev.map((p, idx) => (idx === index ? { ...p, ...patch } : p)));
  };

  const removePrescription = (index) => {
    setPrescriptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const toggleChronic = (val) => {
    setAntChronic((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const setFamilyAnswer = (key, value) => {
    setAntFamily((prev) => ({ ...prev, [key]: prev[key] === value ? '' : value }));
  };

  const setRosAnswer = (key, value) => {
    setRos((prev) => ({ ...prev, [key]: prev[key] === value ? '' : value }));
  };

  const fillClinicalTemplate = () => {
    setAnamnesis(
      'Paciente refiere cefalea pulsátil hemicraneal de 48 horas de evolución acompañada de fotofobia leve y malestar general, sin presencia de náuseas ni fiebre.'
    );
    setPhysicalExam(
      'Paciente consciente, orientado en tiempo, espacio y persona. Mucosas orales húmedas, ruidos cardíacos rítmicos sin soplos, murmullo vesicular conservado.'
    );
    setDiagnoses([
      { cie10_code: 'G43', diagnosis_type: 'definitivo_ingreso', is_primary: true },
    ]);
    setPrescriptions([
      {
        generic_name: 'Paracetamol',
        concentration: '500 mg',
        form: 'Tableta',
        quantity: 12,
        indications: 'Tomar 1 tableta por vía oral cada 8 horas por 4 días después de los alimentos.',
      },
    ]);
    setAntFamily({
      cardiopatias: 'si',
      diabetes: 'no',
      hta: 'si',
      cancer: 'no',
      tuberculosis: 'no',
      mentales: 'no',
    });
    setAntFamilyOther('Padre con cardiopatía hipertensiva; madre con HTA. Sin otros antecedentes de importancia.');
    setRos(Object.fromEntries(ROS_SYSTEMS.map((sys) => [sys.value, 'sin_patologia'])));
    setRosNotes('');
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!selectedApptId) return;

    setCompleting(true);
    setCompleteError(null);
    setCompletedResponse(null);

    const payload = {
      anamnesis: anamnesis.trim(),
      physical_exam: physicalExam.trim() || null,
      diagnoses: diagnoses.map((d) => ({
        cie10_code: d.cie10_code.trim().toUpperCase(),
        diagnosis_type: d.diagnosis_type,
        is_primary: Boolean(d.is_primary),
      })),
      ant_hta: Boolean(antHta),
      ant_hta_years: antHta && antHtaYears ? Number(antHtaYears) : null,
      ant_hta_treatment: antHta ? Boolean(antHtaTreatment) : null,
      ant_hta_medication: antHta && antHtaMedication.trim() ? antHtaMedication.trim() : null,
      ant_dm: Boolean(antDm),
      ant_dm_years: antDm && antDmYears ? Number(antDmYears) : null,
      ant_dm_treatment: antDm ? Boolean(antDmTreatment) : null,
      ant_dm_medication: antDm && antDmMedication.trim() ? antDmMedication.trim() : null,
      ant_chronic: antChronic,
      ant_chronic_other: antChronic.includes('otra') && antChronicOther.trim() ? antChronicOther.trim() : null,
      ant_observations: antObservations.trim() || null,
      ant_family: Object.fromEntries(
        Object.entries(antFamily).filter(([, value]) => value === 'si' || value === 'no')
      ),
      ant_family_other: antFamilyOther.trim() || null,
      ros: Object.fromEntries(
        Object.entries(ros).filter(([, value]) => value === 'sin_patologia' || value === 'alterado')
      ),
      ros_notes: Object.values(ros).includes('alterado') ? rosNotes.trim() || null : null,
      prescriptions: prescriptions.map((p) => ({
        generic_name: p.generic_name.trim(),
        concentration: p.concentration.trim(),
        form: p.form.trim(),
        quantity: Number(p.quantity),
        indications: p.indications.trim(),
      })),
    };

    try {
      const res = await apiRequest(`/api/doctor/appointments/${encodeURIComponent(selectedApptId)}/complete`, {
        method: 'POST',
        body: payload,
      });
      setCompletedResponse({
        message: res.payload?.message,
        requestId: res.requestId,
        data: res.payload?.data,
      });
      await fetchAgenda();
    } catch (err) {
      setCompleteError(err);
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        badge={`Estación 03 · Consultorio Médico${doctorId ? ` · Médico #${doctorId}` : ''}`}
        code="SNS-MSP / HCU-form.002"
        title="Consulta Externa e Historia Clínica"
        description="Evaluación médica ambulatoria bajo normativa MSP Ecuador: anamnesis objetiva, codificación diagnóstica CIE-10, vademécum farmacológico y emisión de Formulario 002 (PDF)."
        icon={Stethoscope}
        actions={
          <div className="flex items-center gap-1 bg-slate-100 border border-slate-200/80 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('agenda')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'agenda'
                  ? 'bg-white text-teal-800 shadow-xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Agenda del Día ({agendaStats.total})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('attend')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'attend'
                  ? 'bg-white text-teal-800 shadow-xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Formulario 002
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-white text-teal-800 shadow-xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Expediente HCU
            </button>
          </div>
        }
      />

      {(!isAuthenticated || role !== 'doctor') && (
        <div className="clinical-panel p-4 border-l-4 border-l-amber-500 bg-amber-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Credencial médica requerida:</strong>{' '}
              {!isAuthenticated
                ? 'Inicie sesión con perfil de Médico Tratante para acceder a la agenda clínica, cerrar atenciones y emitir el Formulario 002.'
                : `Su sesión activa corresponde a "${getRoleLabel(role)}" (${role}). Esta estación requiere rol "doctor".`}
            </span>
          </div>
          <Link
            to="/login"
            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold transition"
          >
            Autenticar como Médico
          </Link>
        </div>
      )}

      {pdfError && <AlertBanner error={pdfError} onClose={() => setPdfError(null)} />}

      {/* TAB 1: AGENDA DEL DÍA */}
      {activeTab === 'agenda' && (
        <div className="space-y-4">
          {/* Resumen rápido de turno */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="clinical-panel p-4 border-l-4 border-l-slate-700">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Turno Hoy</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{agendaStats.total}</p>
            </div>
            <div className="clinical-panel p-4 border-l-4 border-l-sky-600">
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">Pacientes en Espera</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{agendaStats.pending}</p>
            </div>
            <div className="clinical-panel p-4 border-l-4 border-l-emerald-600">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Consultas Cerradas</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{agendaStats.completed}</p>
            </div>
          </div>

          <div className="clinical-panel p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-teal-700" />
                <h2 className="font-bold text-sm sm:text-base text-slate-900">
                  Pacientes Asignados a Consultorio
                </h2>
              </div>
              <button
                type="button"
                onClick={fetchAgenda}
                disabled={loadingAgenda}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAgenda ? 'animate-spin' : ''}`} />
                Actualizar agenda
              </button>
            </div>

            {agendaError && <AlertBanner error={agendaError} />}

            {loadingAgenda && appointments.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((n) => (
                  <div key={n} className="rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex justify-between">
                      <div className="h-4 w-24 rounded skeleton-pulse" />
                      <div className="h-4 w-20 rounded-full skeleton-pulse" />
                    </div>
                    <div className="h-5 w-3/4 rounded skeleton-pulse" />
                    <div className="h-20 w-full rounded-lg skeleton-pulse" />
                  </div>
                ))}
              </div>
            ) : appointments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-10 text-center text-xs text-slate-500">
                No registra citas asignadas para la jornada de hoy. Las admisiones creadas en Recepción aparecerán automáticamente aquí.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {appointments.map((appt) => {
                  const vitals = appt.vital_signs || appt.vitalSigns;
                  const patientName = appt.user?.nombres
                    ? `${appt.user.nombres} · C.I. ${appt.user.cedula}`
                    : getPatientDisplay(appt.user_id);
                  const badge = getStatusBadge(appt.status);

                  return (
                    <div
                      key={appt.id}
                      className="rounded-xl border border-slate-200/90 p-5 bg-white hover:border-teal-300/80 transition flex flex-col justify-between gap-4 shadow-2xs"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            Turno #{appt.id}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase tracking-wide ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        <div>
                          <p className="font-extrabold text-slate-900 text-sm sm:text-base">{patientName}</p>
                          <p className="text-xs font-mono text-slate-500 mt-0.5" title={appt.appointment_date}>
                            Horario programado: {formatClinicalDate(appt.appointment_date)}
                          </p>
                        </div>

                        {vitals ? (
                          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs space-y-1.5">
                            <div className="flex items-center gap-1.5 font-bold text-teal-800">
                              <Activity className="w-3.5 h-3.5 text-teal-600" />
                              <span>Constantes Vitales de Triaje</span>
                            </div>
                            <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px] text-slate-700">
                              <span className="bg-white px-2 py-1 rounded border border-slate-200/70">
                                PA: <strong>{vitals.blood_pressure}</strong>
                              </span>
                              <span className="bg-white px-2 py-1 rounded border border-slate-200/70">
                                FC: <strong>{vitals.heart_rate}</strong> lpm
                              </span>
                              <span className="bg-white px-2 py-1 rounded border border-slate-200/70">
                                T°: <strong>{vitals.temperature}</strong> °C
                              </span>
                              <span className="bg-white px-2 py-1 rounded border border-slate-200/70">
                                FR: <strong>{vitals.respiratory_rate}</strong> rpm
                              </span>
                              <span className="bg-white px-2 py-1 rounded border border-slate-200/70">
                                Peso: <strong>{vitals.weight_kg}</strong> kg
                              </span>
                              <span className="bg-white px-2 py-1 rounded border border-slate-200/70">
                                Talla: <strong>{vitals.height_cm}</strong> cm
                              </span>
                            </div>
                            <p className="text-slate-700 pt-1.5 border-t border-slate-200/70 leading-snug">
                              <span className="font-bold text-slate-800">Motivo de ingreso:</span>{' '}
                              {vitals.reason_for_consultation}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                            Sin registro previo de signos vitales vinculado a esta cita.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                        {appt.status === 'scheduled' && (
                          <button
                            type="button"
                            onClick={() => startAttendAppointment(appt)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer transition"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            Iniciar Atención Clínica
                          </button>
                        )}

                        {appt.status === 'completed' && (
                          <>
                            <button
                              type="button"
                              disabled={pdfLoadingId === appt.id}
                              onClick={() => handleOpenPdf(appt.id, false)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              {pdfLoadingId === appt.id ? 'Abriendo...' : 'Formulario 002'}
                            </button>
                            <button
                              type="button"
                              disabled={pdfLoadingId === appt.id}
                              onClick={() => handleOpenPdf(appt.id, true)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition"
                            >
                              <Download className="w-3.5 h-3.5" />
                              PDF
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => openPatientHistory(appt.user_id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 ml-auto cursor-pointer transition"
                        >
                          <History className="w-3.5 h-3.5" />
                          Ver HCU
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FORMULARIO DE ATENCIÓN CLÍNICA (POST /api/doctor/appointments/{id}/complete) */}
      {activeTab === 'attend' && (
        <form onSubmit={handleCompleteSubmit} className="space-y-5">
          {completeError && <AlertBanner error={completeError} />}

          {completedResponse?.data && (
            <div className="clinical-panel border-l-4 border-l-emerald-600 bg-emerald-50/70 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-950 font-extrabold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{completedResponse.message || 'Atención médica registrada y Formulario 002 generado.'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenPdf(completedResponse.data.id, false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Visualizar Formulario 002 (PDF)
                </button>
              </div>
              {completedResponse.data.evento && (
                <div className="rounded-xl bg-white border border-emerald-200 p-3 text-xs font-mono text-slate-800">
                  <p className="font-sans font-bold text-emerald-900 mb-0.5">
                    Constancia de Cierre Clínico · Evento {completedResponse.data.evento.nombre}
                  </p>
                  <div className="text-[11px] text-slate-600">
                    Estado: {completedResponse.data.evento.estado_anterior} →{' '}
                    <strong className="text-emerald-800">{completedResponse.data.evento.estado_nuevo}</strong> · Trazabilidad:{' '}
                    {completedResponse.data.evento.correlation_id}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bloque A: Identificación del Turno y Paciente */}
          <div className="clinical-panel p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Sección A · Admisión vinculada
                </span>
                <h2 className="font-bold text-sm sm:text-base text-slate-900">
                  Selección de Paciente en Consulta
                </h2>
              </div>
              {selectedAppointmentObj && (
                <span className="text-xs font-mono bg-teal-50 text-teal-800 border border-teal-200 px-2.5 py-1 rounded-md font-semibold">
                  Turno #{selectedAppointmentObj.id}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Citas pendientes en agenda de hoy
                </label>
                <select
                  value={
                    appointments.some((a) => String(a.id) === String(selectedApptId) && a.status === 'scheduled')
                      ? selectedApptId
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) setSelectedApptId(e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="">-- Seleccionar paciente en espera o indicar N.º de cita --</option>
                  {appointments
                    .filter((a) => a.status === 'scheduled')
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        Turno #{a.id} · {a.user?.nombres || getPatientDisplay(a.user_id)} ({formatClinicalDate(a.appointment_date)})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">N.º de Cita *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={selectedApptId}
                  onChange={(e) => setSelectedApptId(e.target.value)}
                  placeholder="Ej. 1"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          </div>

          {/* Bloque C y E: Anamnesis y Examen Físico */}
          <div className="clinical-panel p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Secciones C y E · HCU-form.002
                </span>
                <h2 className="font-bold text-sm sm:text-base text-slate-900">
                  Enfermedad Actual (Anamnesis) y Examen Físico
                </h2>
              </div>
              <button
                type="button"
                onClick={fillClinicalTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Cargar modelo clínico MSP
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">
                  Evolución y Anamnesis Médica (redacción objetiva en tercera persona) *
                </label>
                <span className="text-[11px] font-mono text-slate-400">{anamnesis.length}/5000</span>
              </div>
              <textarea
                rows={4}
                minLength={10}
                maxLength={5000}
                required
                value={anamnesis}
                onChange={(e) => setAnamnesis(e.target.value)}
                placeholder="Ej: Paciente refiere cefalea pulsátil hemicraneal de 48 horas de evolución acompañada de fotofobia leve..."
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  firstPersonWarning
                    ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500'
                    : 'border-slate-300 focus:ring-teal-600'
                }`}
              />
              {firstPersonWarning ? (
                <p className="text-xs text-rose-700 font-semibold mt-1">{firstPersonWarning}</p>
              ) : (
                <p className="text-[11px] text-slate-500 mt-1">
                  Norma técnica HCU-MSP: emplear redacción clínica impersonal ("Paciente refiere...", "Presenta...").
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Examen Físico Regional / Sistémico
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={physicalExam}
                onChange={(e) => setPhysicalExam(e.target.value)}
                placeholder="Ej: Paciente consciente, orientado en las tres esferas, mucosas orales húmedas, cardiopulmonar sin alteraciones."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          {/* Bloque H: Diagnósticos CIE-10 */}
          <div className="clinical-panel p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Sección H · Codificación OMS
                </span>
                <h2 className="font-bold text-sm sm:text-base text-slate-900">
                  Diagnósticos Clínicos CIE-10 (1 a 10 registros) *
                </h2>
              </div>
              <button
                type="button"
                onClick={addDiagnosis}
                disabled={diagnoses.length >= 10}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold cursor-pointer transition"
              >
                <Plus className="w-3.5 h-3.5" /> Añadir diagnóstico
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={cieSearch}
                onChange={(e) => setCieSearch(e.target.value)}
                placeholder="Buscar en catálogo CIE-10 por código o patología (ej. migraña, J00, hipertensión, I10)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="space-y-2.5">
              {diagnoses.map((diag, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                >
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Descriptor CIE-10</label>
                    <select
                      value={filteredCie10.some((c) => c.code === diag.cie10_code) ? diag.cie10_code : ''}
                      onChange={(e) => {
                        if (e.target.value) updateDiagnosis(idx, { cie10_code: e.target.value });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    >
                      <option value="">-- Código directo ({diag.cie10_code || 'N/D'}) --</option>
                      {filteredCie10.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} — {c.description}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Código *</label>
                    <input
                      type="text"
                      required
                      value={diag.cie10_code}
                      onChange={(e) => updateDiagnosis(idx, { cie10_code: e.target.value.toUpperCase() })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono font-bold uppercase bg-white"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Condición *</label>
                    <select
                      value={diag.diagnosis_type}
                      onChange={(e) => updateDiagnosis(idx, { diagnosis_type: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    >
                      {DIAGNOSIS_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2 flex items-center justify-between gap-2 pt-4">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="primary_diagnosis"
                        checked={diag.is_primary}
                        onChange={() => updateDiagnosis(idx, { is_primary: true })}
                        className="accent-teal-700"
                      />
                      Principal
                    </label>
                    {diagnoses.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDiagnosis(idx)}
                        className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                        title="Eliminar diagnóstico"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bloque D: Antecedentes Patológicos Personales */}
          <div className="clinical-panel p-5 sm:p-6 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                Sección D · Riesgo Crónico Metabólico
              </span>
              <h2 className="font-bold text-sm sm:text-base text-slate-900">
                Antecedentes Patológicos Personales
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* HTA */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm font-bold text-slate-800">Hipertensión Arterial (HTA)</span>
                  <input
                    type="checkbox"
                    checked={antHta}
                    onChange={(e) => setAntHta(e.target.checked)}
                    className="w-4 h-4 accent-teal-700"
                  />
                </label>
                {antHta && (
                  <div className="space-y-2 pt-2 border-t border-slate-200/70 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Años de evolución</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={antHtaYears}
                          onChange={(e) => setAntHtaYears(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                        />
                      </div>
                      <label className="flex items-center gap-2 pt-5 cursor-pointer font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={antHtaTreatment}
                          onChange={(e) => setAntHtaTreatment(e.target.checked)}
                          className="accent-teal-700"
                        />
                        <span>En tratamiento activo</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      maxLength={200}
                      value={antHtaMedication}
                      onChange={(e) => setAntHtaMedication(e.target.value)}
                      placeholder="Esquema antihipertensivo habitual (ej. Losartán 50 mg QD)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                )}
              </div>

              {/* Diabetes Mellitus */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm font-bold text-slate-800">Diabetes Mellitus (DM)</span>
                  <input
                    type="checkbox"
                    checked={antDm}
                    onChange={(e) => setAntDm(e.target.checked)}
                    className="w-4 h-4 accent-teal-700"
                  />
                </label>
                {antDm && (
                  <div className="space-y-2 pt-2 border-t border-slate-200/70 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Años de evolución</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={antDmYears}
                          onChange={(e) => setAntDmYears(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                        />
                      </div>
                      <label className="flex items-center gap-2 pt-5 cursor-pointer font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={antDmTreatment}
                          onChange={(e) => setAntDmTreatment(e.target.checked)}
                          className="accent-teal-700"
                        />
                        <span>En tratamiento activo</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      maxLength={200}
                      value={antDmMedication}
                      onChange={(e) => setAntDmMedication(e.target.value)}
                      placeholder="Medicación hipoglucemiante habitual (ej. Metformina 850 mg)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Comorbilidades crónicas adicionales</label>
              <div className="flex flex-wrap gap-2">
                {CHRONIC_CONDITIONS.map((cond) => {
                  const checked = antChronic.includes(cond.value);
                  return (
                    <button
                      key={cond.value}
                      type="button"
                      onClick={() => toggleChronic(cond.value)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                        checked
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {cond.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {antChronic.includes('otra') && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Detalle de otra patología crónica
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={antChronicOther}
                  onChange={(e) => setAntChronicOther(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Alergias medicamentosas y antecedentes quirúrgicos
              </label>
              <textarea
                rows={2}
                maxLength={2000}
                value={antObservations}
                onChange={(e) => setAntObservations(e.target.value)}
                placeholder="Ej: No refiere alergias medicamentosas conocidas (RAM negativas)..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Bloque F: Antecedentes Familiares */}
          <div className="clinical-panel p-5 sm:p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                Sección F · Antecedentes Heredofamiliares
              </span>
              <h2 className="font-bold text-sm sm:text-base text-slate-900">Antecedentes Familiares</h2>
              <p className="text-[11px] text-slate-500 mt-1">
                Selecciona Sí o No por cada condición. Se imprime en el Formulario 002.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {FAMILY_HISTORY_CONDITIONS.map((cond) => {
                const current = antFamily[cond.value];
                return (
                  <div
                    key={cond.value}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2"
                  >
                    <span className="text-xs font-semibold text-slate-700">{cond.label}</span>
                    <div className="flex gap-1">
                      {[
                        ['si', 'Sí'],
                        ['no', 'No'],
                      ].map(([val, text]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setFamilyAnswer(cond.value, val)}
                          aria-pressed={current === val}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                            current === val
                              ? val === 'si'
                                ? 'bg-amber-100 border-amber-400 text-amber-900'
                                : 'bg-teal-600 border-teal-600 text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Otros antecedentes familiares
              </label>
              <input
                type="text"
                maxLength={300}
                value={antFamilyOther}
                onChange={(e) => setAntFamilyOther(e.target.value)}
                placeholder="Ej: Padre con cardiopatía hipertensiva; madre con HTA."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Bloque G: Revisión Actual de Órganos y Sistemas */}
          <div className="clinical-panel p-5 sm:p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                Sección G · Revisión por Sistemas
              </span>
              <h2 className="font-bold text-sm sm:text-base text-slate-900">
                Revisión Actual de Órganos y Sistemas
              </h2>
              <p className="text-[11px] text-slate-500 mt-1">
                Marca &quot;Sin patología&quot; o &quot;Con hallazgo&quot; por sistema. Se imprime en el Formulario 002.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {ROS_SYSTEMS.map((sys) => {
                const current = ros[sys.value];
                return (
                  <div
                    key={sys.value}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2"
                  >
                    <span className="text-xs font-semibold text-slate-700">{sys.label}</span>
                    <div className="flex gap-1">
                      {[
                        ['sin_patologia', 'Sin patología'],
                        ['alterado', 'Con hallazgo'],
                      ].map(([val, text]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setRosAnswer(sys.value, val)}
                          aria-pressed={current === val}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                            current === val
                              ? val === 'sin_patologia'
                                ? 'bg-teal-600 border-teal-600 text-white'
                                : 'bg-amber-100 border-amber-400 text-amber-900'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {Object.values(ros).includes('alterado') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hallazgos de la revisión por sistemas
                </label>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={rosNotes}
                  onChange={(e) => setRosNotes(e.target.value)}
                  placeholder="Describe los hallazgos encontrados por sistema."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>

          {/* Bloque I: Prescripciones / Receta médica */}
          <div className="clinical-panel p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200/80 text-teal-700 flex items-center justify-center">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                    Sección I · Cuadro Nacional de Medicamentos Básicos (CNMB)
                  </span>
                  <h2 className="font-bold text-sm sm:text-base text-slate-900">
                    Plan Terapéutico y Receta Médica (Opcional, máx. 20 ítems)
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={addBlankPrescription}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-bold cursor-pointer transition"
              >
                <Plus className="w-3.5 h-3.5" /> Prescripción libre
              </button>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={medSearch}
                  onChange={(e) => setMedSearch(e.target.value)}
                  placeholder="Buscar fármaco por DCI / nombre genérico (ej. Paracetamol, Amoxicilina, Losartán, Omeprazol)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {filteredMedications.map((m, idx) => (
                  <button
                    key={`${m.generic_name}-${m.concentration}-${idx}`}
                    type="button"
                    onClick={() => addPrescriptionFromCatalog(m)}
                    className="px-2.5 py-1 rounded-lg bg-teal-50/80 hover:bg-teal-100 border border-teal-200 text-[11px] font-semibold text-teal-900 cursor-pointer transition"
                  >
                    + {m.generic_name} {m.concentration} ({m.form})
                  </button>
                ))}
              </div>
            </div>

            {prescriptions.length > 0 && (
              <div className="space-y-3 pt-2">
                {prescriptions.map((p, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3 text-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block font-bold text-slate-600 mb-1">Denominación Común Internacional (DCI) *</label>
                        <input
                          type="text"
                          required
                          value={p.generic_name}
                          onChange={(e) => updatePrescription(idx, { generic_name: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">Concentración *</label>
                        <input
                          type="text"
                          required
                          value={p.concentration}
                          onChange={(e) => updatePrescription(idx, { concentration: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">Forma / Cantidad *</label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            required
                            value={p.form}
                            onChange={(e) => updatePrescription(idx, { form: e.target.value })}
                            placeholder="Tableta"
                            className="w-2/3 rounded-lg border border-slate-300 px-2 py-1.5 bg-white"
                          />
                          <input
                            type="number"
                            min={1}
                            max={1000}
                            required
                            value={p.quantity}
                            onChange={(e) => updatePrescription(idx, { quantity: e.target.value })}
                            className="w-1/3 rounded-lg border border-slate-300 px-2 py-1.5 font-mono bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={p.indications}
                        onChange={(e) => updatePrescription(idx, { indications: e.target.value })}
                        placeholder="Posología e indicaciones para el paciente (vía, frecuencia, duración)..."
                        className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => removePrescription(idx)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="Quitar medicamento"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={completing || Boolean(firstPersonWarning)}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
          >
            <ClipboardCheck className="w-5 h-5" />
            <span>
              {completing
                ? 'Firmando atención clínica y generando Formulario 002...'
                : 'Firmar y Cerrar Consulta Externa (Generar Formulario 002)'}
            </span>
          </button>
        </form>
      )}

      {/* TAB 3: HISTORIAL CLÍNICO (GET /api/patients/{user_id}/history) */}
      {activeTab === 'history' && (
        <div className="clinical-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-end gap-3 pb-4 border-b border-slate-100">
            <div className="flex-1 min-w-[240px]">
              <label className="block text-xs font-bold text-slate-700 mb-1">Paciente registrado en padrón</label>
              <select
                value={SEEDED_PATIENTS.some((p) => String(p.id) === String(historyPatientId)) ? historyPatientId : 'custom'}
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    setHistoryPatientId(e.target.value);
                    fetchPatientHistory(e.target.value);
                  }
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {SEEDED_PATIENTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    HCU #{p.id} · {p.nombres} (C.I. {p.cedula})
                  </option>
                ))}
                <option value="custom">Búsqueda manual por ID interno</option>
              </select>
            </div>
            <div className="w-36">
              <label className="block text-xs font-bold text-slate-700 mb-1">N.º HCU / ID</label>
              <input
                type="number"
                min={1}
                value={historyPatientId}
                onChange={(e) => setHistoryPatientId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <button
              type="button"
              onClick={() => fetchPatientHistory(historyPatientId)}
              disabled={loadingHistory}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition"
            >
              <History className="w-4 h-4" />
              {loadingHistory ? 'Consultando...' : 'Consultar Expediente'}
            </button>
          </div>

          {historyError && <AlertBanner error={historyError} />}

          {loadingHistory ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div key={n} className="rounded-xl border border-slate-200 p-5 space-y-2.5">
                  <div className="h-4 w-48 rounded skeleton-pulse" />
                  <div className="h-4 w-full rounded skeleton-pulse" />
                  <div className="h-4 w-2/3 rounded skeleton-pulse" />
                </div>
              ))}
            </div>
          ) : historyList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-10 text-center text-xs text-slate-500">
              Seleccione un paciente del padrón y pulse <strong>Consultar Expediente</strong> para visualizar sus atenciones ambulatorias previas.
            </div>
          ) : (
            <div className="space-y-4">
              {historyList.map((entry) => {
                const vitals = entry.vital_signs || entry.vitalSigns;
                const diags = Array.isArray(entry.diagnoses) ? entry.diagnoses : [];
                const rx = Array.isArray(entry.prescriptions) ? entry.prescriptions : [];
                const badge = getStatusBadge(entry.status);

                return (
                  <div
                    key={entry.id}
                    className="p-5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900">Atención #{entry.id}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <span className="font-mono text-slate-500" title={entry.appointment_date}>
                          {formatClinicalDate(entry.appointment_date)}
                        </span>
                      </div>

                      {entry.status === 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleOpenPdf(entry.id, false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer transition"
                        >
                          <FileText className="w-3.5 h-3.5" /> Formulario 002 (PDF)
                        </button>
                      )}
                    </div>

                    {entry.anamnesis && (
                      <div className="bg-white rounded-lg border border-slate-200/80 p-3 leading-relaxed">
                        <span className="font-bold text-slate-800">Evolución clínica:</span>{' '}
                        <span className="text-slate-700">{entry.anamnesis}</span>
                      </div>
                    )}

                    {vitals && (
                      <div className="font-mono text-[11px] text-slate-600 flex flex-wrap gap-3">
                        <span>PA: <strong>{vitals.blood_pressure}</strong></span>
                        <span>FC: <strong>{vitals.heart_rate}</strong> lpm</span>
                        <span>T°: <strong>{vitals.temperature}</strong> °C</span>
                        <span>Peso: <strong>{vitals.weight_kg}</strong> kg</span>
                      </div>
                    )}

                    {diags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {diags.map((d, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-md bg-teal-50 border border-teal-200 text-teal-900 font-semibold"
                          >
                            {d.cie10_code} · {d.cie10_description || d.diagnosis_type}
                          </span>
                        ))}
                      </div>
                    )}

                    {rx.length > 0 && (
                      <div className="pt-2 border-t border-slate-200/80 space-y-1">
                        <p className="font-bold text-slate-700">Farmacoterapia prescrita:</p>
                        {rx.map((r, i) => (
                          <p key={i} className="text-slate-600">
                            • <strong>{r.generic_name}</strong> {r.concentration} ({r.form}) × {r.quantity} — {r.indications}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal de Vista Previa del PDF Formulario 002 */}
      {pdfModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full h-[86vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  SNS-MSP / HCU-form.002 · Consulta Externa #{pdfModal.appointmentId}
                </h3>
                <p className="text-[11px] font-mono text-slate-500">
                  Documento clínico firmado · X-Request-ID: {pdfModal.requestId}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={pdfModal.objectUrl}
                  download={`formulario002_cita_${pdfModal.appointmentId}.pdf`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition"
                >
                  <Download className="w-3.5 h-3.5" /> Descargar PDF
                </a>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(pdfModal.objectUrl);
                    setPdfModal(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              title="Formulario 002 PDF"
              src={pdfModal.objectUrl}
              className="flex-1 w-full bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
