import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dumbbell,
  TrendingUp,
  Scale,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Timer,
  Play,
  Pause,
  Plus,
  Trash2,
  SlidersHorizontal,
  Copy,
  Check,
  LogOut,
  Cloud,
} from 'lucide-react';
import { supabase } from './supabaseClient';

const STORAGE_KEY = 'projekt_progres_fbw_v2';

const DEFAULT_PLANS = {
  A: [
    { id: 'a1', name: 'Przysiad ze sztangą (3010, RIR 1-2)', sets: 3, minReps: 6, maxReps: 8, targetWeight: 45, restSec: 150 },
    { id: 'a2', name: 'Wyciskanie sztangi leżąc (2010, RIR 1-2)', sets: 3, minReps: 6, maxReps: 8, targetWeight: 55, restSec: 120 },
    { id: 'a3', name: 'Wiosłowanie maszyną (2110, RIR 1-2)', sets: 3, minReps: 6, maxReps: 12, targetWeight: 70, restSec: 120 },
    { id: 'a4a', name: '[SS1 A] Uginanie podudzi (maszyna, 3011)', sets: 3, minReps: 10, maxReps: 12, targetWeight: 10, restSec: 0 },
    { id: 'a4b', name: '[SS1 B] Wznosy hantli bokiem (2011, RIR 1)', sets: 3, minReps: 12, maxReps: 15, targetWeight: 8, restSec: 70 },
    { id: 'a5a', name: '[SS2 A] Triceps hantle (2010)', sets: 3, minReps: 10, maxReps: 12, targetWeight: 9, restSec: 0 },
    { id: 'a5b', name: '[SS2 B] Biceps hantle (2011, RIR 1)', sets: 3, minReps: 10, maxReps: 12, targetWeight: 12, restSec: 60 },
    { id: 'a6', name: 'Brzuch — Kura Workout', sets: 1, minReps: 1, maxReps: 1, targetWeight: 0, restSec: 0 },
  ],
  B: [
    { id: 'b1', name: 'Przysiad bułgarski — hantle (2010, RIR 1-2)', sets: 3, minReps: 8, maxReps: 10, targetWeight: 7, restSec: 90 },
    { id: 'b2', name: 'Podciąganie nachwytem (2110, RIR 1-2)', sets: 3, minReps: 1, maxReps: 15, targetWeight: 0, restSec: 120 },
    { id: 'b3', name: 'Wyciskanie żołnierskie hantlami / OHP (2010)', sets: 3, minReps: 6, maxReps: 8, targetWeight: 16, restSec: 120 },
    { id: 'b4', name: 'Maszyna na klatkę — Incline (2010, RIR 1-2)', sets: 3, minReps: 8, maxReps: 10, targetWeight: 45, restSec: 120 },
    { id: 'b5a', name: '[SS1 A] Face Pull (brama, 2111)', sets: 3, minReps: 12, maxReps: 15, targetWeight: 14, restSec: 0 },
    { id: 'b5b', name: '[SS1 B] Allachy / Cable Crunch (2011, RIR 1)', sets: 3, minReps: 10, maxReps: 15, targetWeight: 0, restSec: 60 },
    { id: 'b6a', name: '[SS2 A] Biceps na bramie (2010)', sets: 3, minReps: 8, maxReps: 10, targetWeight: 25, restSec: 0 },
    { id: 'b6b', name: '[SS2 B] Triceps na bramie (2010, RIR 1)', sets: 3, minReps: 10, maxReps: 12, targetWeight: 21, restSec: 60 },
  ],
};

function normalizeState(parsed) {
  return {
    plans: parsed?.plans?.A && parsed?.plans?.B ? parsed.plans : DEFAULT_PLANS,
    sessions: Array.isArray(parsed?.sessions) ? parsed.sessions : [],
    measurements: Array.isArray(parsed?.measurements) ? parsed.measurements : [],
  };
}

function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { plans: DEFAULT_PLANS, sessions: [], measurements: [] };
    return normalizeState(JSON.parse(raw));
  } catch {
    return { plans: DEFAULT_PLANS, sessions: [], measurements: [] };
  }
}

function MiniLineChart({ points, label, unit, stroke = '#34d399' }) {
  const valid = points.filter((p) => typeof p.value === 'number' && !Number.isNaN(p.value));
  if (valid.length < 2) {
    return (
      <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3 text-xs text-zinc-500">
        {label}: dodaj co najmniej 2 wpisy, żeby zobaczyć wykres.
      </div>
    );
  }
  const w = 520, h = 120, pad = 16;
  const values = valid.map((p) => p.value);
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const coords = valid.map((p, i) => ({
    x: pad + (i / (valid.length - 1)) * (w - pad * 2),
    y: h - pad - ((p.value - min) / span) * (h - pad * 2),
    ...p,
  }));
  const last = valid[valid.length - 1].value, first = valid[0].value;
  const diff = Number((last - first).toFixed(1));

  return (
    <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-zinc-200">{label}</span>
        <span className="font-mono text-zinc-400">
          min {min} • max {max} • zmiana {diff >= 0 ? `+${diff}` : diff} {unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-28 overflow-visible">
        <polyline
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={coords.map((c) => `${c.x},${c.y}`).join(' ')}
        />
        {coords.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r="3.5" fill={stroke} />
        ))}
      </svg>
    </div>
  );
}

export default function App() {
  const [authReady, setAuthReady] = useState(!supabase);
  const [user, setUser] = useState(null);
  const [offlineMode, setOfflineMode] = useState(!supabase);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState('workout');
  const [planKey, setPlanKey] = useState('A');
  const [state, setState] = useState(loadLocalState);
  const [cloudStatus, setCloudStatus] = useState('lokalnie');

  const skipNextCloudSave = useRef(false);

  const [draftWeight, setDraftWeight] = useState({});
  const [draftReps, setDraftReps] = useState({});
  const [doneMap, setDoneMap] = useState({});

const [timerEndAt, setTimerEndAt] = useState(null);
  const [timerPausedSec, setTimerPausedSec] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSec, setTimerSec] = useState(120);
  const timerDoneBeepedRef = useRef(false);

  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [goalMode, setGoalMode] = useState('bulk');

  const [newEx, setNewEx] = useState({
    name: '',
    sets: '3',
    minReps: '6',
    maxReps: '8',
    targetWeight: '30',
    restSec: '120',
  });
  const [selectedChartEx, setSelectedChartEx] = useState('a1');
  const [copiedReport, setCopiedReport] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthReady(true);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !user) return;
    let cancelled = false;
    setCloudStatus('synchronizacja...');
    (async () => {
      const { data, error } = await supabase
        .from('user_fbw_state')
        .select('state')
        .eq('user_id', user.id)
        .maybeSingle();

      if (cancelled) return;
      if (error) {
        setCloudStatus('błąd chmury');
        return;
      }

      skipNextCloudSave.current = true;
      if (data?.state && Object.keys(data.state).length > 0) {
        const normalized = normalizeState(data.state);
        setState(normalized);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized)); } catch {}
        setCloudStatus('zsynchronizowano');
      } else {
        const local = loadLocalState();
        setState(local);
        await supabase.from('user_fbw_state').upsert({
          user_id: user.id,
          state: local,
          updated_at: new Date().toISOString(),
        });
        setCloudStatus('utworzono w chmurze');
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}

    if (!supabase || !user) {
      setCloudStatus('lokalnie');
      return;
    }
    if (skipNextCloudSave.current) {
      skipNextCloudSave.current = false;
      return;
    }

    const handle = setTimeout(async () => {
      setCloudStatus('zapis...');
      const { error } = await supabase.from('user_fbw_state').upsert({
        user_id: user.id,
        state,
        updated_at: new Date().toISOString(),
      });
      setCloudStatus(error ? 'błąd zapisu' : 'zapisano w chmurze');
    }, 600);

    return () => clearTimeout(handle);
  }, [state, user]);

  const playTimerAlert = () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close().catch(() => {});
      }, 280);
    } catch {}
  };

  useEffect(() => {
    const syncTimer = () => {
      if (!timerRunning || !timerEndAt) {
        setTimerSec(timerPausedSec);
        return;
      }
      const left = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
      setTimerSec(left);
      if (left <= 0) {
        setTimerRunning(false);
        setTimerEndAt(null);
        setTimerPausedSec(0);
        if (!timerDoneBeepedRef.current) {
          timerDoneBeepedRef.current = true;
          playTimerAlert();
          notify('Koniec przerwy!');
        }
      }
    };

    syncTimer();
    if (!timerRunning) return;

    const id = setInterval(syncTimer, 250);
    const onVis = () => syncTimer();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);

    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
    };
  }, [timerRunning, timerEndAt, timerPausedSec]);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  async function handleAuth(e) {
    e.preventDefault();
    if (!supabase) return;
    setAuthError('');
    setAuthBusy(true);
    try {
      if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        notify('Konto utworzone — sprawdź maila lub zaloguj się.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setAuthError(err?.message || 'Nie udało się zalogować.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setOfflineMode(false);
  }

  const exercises = state.plans[planKey] || [];
  const allExercises = useMemo(
    () => [...(state.plans.A || []), ...(state.plans.B || [])],
    [state.plans]
  );

  const lastByExercise = useMemo(() => {
    const map = {};
    for (const s of state.sessions) {
      for (const item of s.entries || []) {
        if (!map[item.id]) map[item.id] = item;
      }
    }
    return map;
  }, [state.sessions]);

  const refreshFromCloud = async () => {
    if (!supabase || !user) return;
    setCloudStatus('synchronizowanie...');
    const { data, error } = await supabase
      .from('user_fbw_state')
      .select('state')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      setCloudStatus('błąd chmury');
      return;
    }

    skipNextCloudSave.current = true;
    if (data?.state && Object.keys(data.state).length > 0) {
      const normalized = normalizeState(data.state);
      setState(normalized);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      } catch {}
      setCloudStatus('zsynchronizowano');
      notify('Odświeżono dane z chmury');
    } else {
      setCloudStatus('brak danych w chmurze');
    }
  };

  const resetDefaultPlans = () => {
    if (!window.confirm('Przywrócić domyślne plany A i B? Historia treningów zostanie.')) return;
    setState((prev) => {
      const next = {
        ...prev,
        plans: {
          A: DEFAULT_PLANS.A.map((item) => ({ ...item })),
          B: DEFAULT_PLANS.B.map((item) => ({ ...item })),
        },
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    notify('Przywrócono plany A/B');
  };

function getSuggestion(ex) {
    const prev = lastByExercise[ex.id];
    const baseWeight = prev ? prev.weight : ex.targetWeight;
    const baseReps = prev ? prev.reps : ex.minReps;
    if (!prev) return { baseWeight, baseReps, note: 'Start bazowy' };
    if (prev.reps >= ex.maxReps) {
      const nextWeight = Number((prev.weight + 2.5).toFixed(1));
      return {
        baseWeight,
        baseReps,
        note: `Progres: było ${prev.reps} powt. → rozważ ${nextWeight} kg`,
      };
    }
    return { baseWeight, baseReps, note: `Cel: dobić do ${ex.maxReps} powt.` };
  }

  function isPlateau(exId) {
    const hist = state.sessions
      .flatMap((s) => s.entries || [])
      .filter((e) => e.id === exId)
      .slice(0, 3);
    if (hist.length < 3) return false;
    return hist.every((h) => h.weight === hist[0].weight && h.reps <= hist[0].reps);
  }

function startRest(seconds) {
    const sec = seconds || 120;
    timerDoneBeepedRef.current = false;
    setTimerPausedSec(sec);
    setTimerSec(sec);
    setTimerEndAt(Date.now() + sec * 1000);
    setTimerRunning(true);
  }

  function saveWorkout(e) {
    e.preventDefault();
    const entries = exercises.map((ex) => {
      const sug = getSuggestion(ex);
      const weight = Number(
        draftWeight[ex.id] !== '' && draftWeight[ex.id] !== undefined ? draftWeight[ex.id] : sug.baseWeight
      );
      const reps = Number(
        draftReps[ex.id] !== '' && draftReps[ex.id] !== undefined ? draftReps[ex.id] : sug.baseReps
      );
      return { id: ex.id, name: ex.name, weight, reps };
    });

    const session = {
      id: String(Date.now()),
      date: new Date().toISOString().slice(0, 10),
      plan: planKey,
      entries,
    };

    setState((prev) => ({ ...prev, sessions: [session, ...prev.sessions] }));
    setDraftWeight({});
    setDraftReps({});
    setDoneMap({});
    setTimerRunning(false);
    setTimerEndAt(null);
    setTimerPausedSec(120);
    setTimerSec(120);
    notify(`Zapisano trening Plan ${planKey}`);
  }

  function addExercise(e) {
    e.preventDefault();
    if (!newEx.name.trim()) return;
    const minReps = Math.max(1, Number(newEx.minReps) || 6);
    const maxReps = Math.max(minReps, Number(newEx.maxReps) || minReps);
    const item = {
      id: `${planKey.toLowerCase()}_${Date.now()}`,
      name: newEx.name.trim(),
      sets: Math.max(1, Number(newEx.sets) || 3),
      minReps,
      maxReps,
      targetWeight: Number(newEx.targetWeight) || 0,
      restSec: Math.max(15, Number(newEx.restSec) || 120),
    };
    setState((prev) => ({
      ...prev,
      plans: { ...prev.plans, [planKey]: [...prev.plans[planKey], item] },
    }));
    setNewEx((prev) => ({ ...prev, name: '' }));
    notify('Dodano ćwiczenie');
  }

  function updateExercise(id, patch) {
    setState((prev) => ({
      ...prev,
      plans: {
        ...prev.plans,
        [planKey]: prev.plans[planKey].map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)),
      },
    }));
  }

  function removeExercise(id) {
    setState((prev) => ({
      ...prev,
      plans: { ...prev.plans, [planKey]: prev.plans[planKey].filter((x) => x.id !== id) },
    }));
  }

  function saveMeasurement(e) {
    e.preventDefault();
    if (!weightKg && !waistCm) return;
    const entry = {
      id: String(Date.now()),
      date: new Date().toISOString().slice(0, 10),
      weight: weightKg ? Number(weightKg) : null,
      waist: waistCm ? Number(waistCm) : null,
      goalMode,
    };
    setState((prev) => ({ ...prev, measurements: [entry, ...prev.measurements] }));
    setWeightKg('');
    setWaistCm('');
    notify('Dodano pomiar');
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `projekt-progres-fbw-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setState(normalizeState(parsed));
        notify('Zaimportowano backup');
      } catch {
        notify('Błędny plik JSON');
      }
    };
    reader.readAsText(file);
  }

  function buildAiReport() {
    const recentSessions = state.sessions.slice(0, 8);
    const recentMeas = state.measurements.slice(0, 6);
    const plateaus = allExercises.filter((ex) => isPlateau(ex.id)).map((ex) => ex.name);

    return [
      'Raport z aplikacji Projekt Progres (FBW 3x/tydz. — analiza dla Gemini):',
      `Data: ${new Date().toISOString().slice(0, 10)}`,
      `Liczba zapisanych treningów: ${state.sessions.length}`,
      `Sygnały stagnacji (3x brak progresu): ${plateaus.length ? plateaus.join(', ') : 'brak'}`,
      '',
      'Ostatnie pomiary sylwetki:',
      ...(recentMeas.length
        ? recentMeas.map((m) => `- ${m.date}: waga ${m.weight ?? '—'} kg, talia ${m.waist ?? '—'} cm (${m.goalMode})`)
        : ['- brak danych']),
      '',
      'Ostatnie sesje treningowe:',
      ...(recentSessions.length
        ? recentSessions.map(
            (s) =>
              `- ${s.date} [Plan ${s.plan}]: ` +
              (s.entries || []).map((e) => `${e.name} ${e.weight}kg×${e.reps}`).join('; ')
          )
        : ['- brak danych']),
    ].join('\n');
  }

  async function copyAiReport() {
    const text = buildAiReport();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedReport(true);
    notify('Skopiowano raport dla Gemini');
    setTimeout(() => setCopiedReport(false), 2500);
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-300 flex items-center justify-center text-sm">
        Ładowanie sesji...
      </div>
    );
  }

  if (supabase && !user && !offlineMode) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800 p-6 space-y-4">
          <div>
            <h1 className="text-xl font-bold">Projekt Progres</h1>
            <p className="text-xs text-zinc-400 mt-1">
              Osobne konto dla Ciebie i znajomych • Synchronizacja PC ↔ iPhone
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-950 p-1 border border-zinc-800">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setAuthError(''); }}
              className={`rounded-lg py-1.5 text-xs font-semibold ${authMode === 'login' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400'}`}
            >
              Logowanie
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('signup'); setAuthError(''); }}
              className={`rounded-lg py-1.5 text-xs font-semibold ${authMode === 'signup' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400'}`}
            >
              Rejestracja
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            <input
              type="email"
              required
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Hasło (min. 6 znaków)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
            {authError && <p className="text-xs text-rose-400">{authError}</p>}
            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-xl bg-emerald-500 text-zinc-950 font-bold py-2.5 text-sm hover:bg-emerald-400 disabled:opacity-60"
            >
              {authBusy ? 'Chwila...' : authMode === 'login' ? 'Zaloguj się' : 'Utwórz konto'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setOfflineMode(true)}
            className="w-full rounded-xl bg-zinc-800 text-zinc-300 py-2 text-xs font-medium hover:bg-zinc-700"
          >
            Kontynuuj lokalnie (bez chmury)
          </button>
        </div>
      </div>
    );
  }

  const mm = String(Math.floor(timerSec / 60)).padStart(2, '0');
  const ss = String(timerSec % 60).padStart(2, '0');
  const completedCount = exercises.filter((ex) => doneMap[ex.id]).length;

  const chronoMeasurements = [...state.measurements].reverse();
  const weightSeries = chronoMeasurements.map((m) => ({ label: m.date, value: m.weight }));
  const waistSeries = chronoMeasurements.map((m) => ({ label: m.date, value: m.waist }));

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-24">
      <div className="max-w-3xl mx-auto px-4 pt-6 space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Projekt Progres</h1>
            <p className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              {user ? `${user.email} • ${cloudStatus}` : 'Tryb lokalny'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyAiReport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/50 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
            >
              {copiedReport ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedReport ? 'Skopiowano' : 'Raport dla Gemini'}
            </button>
            <button
              type="button"
              onClick={refreshFromCloud}
              className="flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-2 text-xs font-medium"
              title="Pobierz najnowsze dane z chmury"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Odśwież
            </button>
            <button
              type="button"
              onClick={resetDefaultPlans}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-medium hover:bg-zinc-800"
              title="Przywróć domyślne plany A i B"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset planów
            </button>
            <button onClick={exportJson} className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-medium hover:bg-zinc-800">
              <Download className="w-3.5 h-3.5" /> Eksport
            </button>
            <label className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-medium hover:bg-zinc-800 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import
              <input type="file" accept="application/json" onChange={importJson} className="hidden" />
            </label>
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-medium hover:bg-zinc-800 text-rose-300"
              >
                <LogOut className="w-3.5 h-3.5" /> Wyloguj
              </button>
            ) : (
              supabase && (
                <button
                  type="button"
                  onClick={() => setOfflineMode(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-medium hover:bg-zinc-800 text-emerald-300"
                >
                  Zaloguj
                </button>
              )
            )}
          </div>
        </header>

        {toast && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-2.5 text-sm text-emerald-300">
            {toast}
          </div>
        )}

        <div className="flex items-center justify-between rounded-2xl bg-zinc-900/90 border border-zinc-800 px-4 py-3">
          <div className="flex items-center gap-3">
            <Timer className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-400">Stoper przerwy</div>
              <div className="text-xl font-mono font-bold tabular-nums">{mm}:{ss}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (timerRunning) {
                  const left = timerEndAt ? Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000)) : timerSec;
                  setTimerPausedSec(left);
                  setTimerSec(left);
                  setTimerEndAt(null);
                  setTimerRunning(false);
                } else {
                  const base = timerSec > 0 ? timerSec : 120;
                  timerDoneBeepedRef.current = false;
                  setTimerPausedSec(base);
                  setTimerSec(base);
                  setTimerEndAt(Date.now() + base * 1000);
                  setTimerRunning(true);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 text-zinc-950 font-semibold px-3.5 py-2 text-xs hover:bg-emerald-400"
            >
              {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {timerRunning ? 'Pauza' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => {
                timerDoneBeepedRef.current = false;
                setTimerRunning(false);
                setTimerEndAt(null);
                setTimerPausedSec(120);
                setTimerSec(120);
              }}
              className="rounded-xl bg-zinc-800 p-2 text-zinc-300 hover:bg-zinc-700"
              title="Reset 2:00"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
          </div>

        <nav className="grid grid-cols-4 gap-2 rounded-2xl bg-zinc-900 p-1.5 border border-zinc-800">
          {[
            { id: 'workout', label: 'Trening', icon: Dumbbell },
            { id: 'body', label: 'Sylwetka', icon: Scale },
            { id: 'history', label: `Logi (${state.sessions.length})`, icon: TrendingUp },
            { id: 'edit', label: 'Plan', icon: SlidersHorizontal },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                tab === id ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </nav>

        {tab === 'workout' && (
          <form onSubmit={saveWorkout} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex gap-2">
                {['A', 'B'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPlanKey(k)}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold border ${
                      planKey === k
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    Plan {k} ({state.plans[k]?.length || 0})
                  </button>
                ))}
              </div>
              <span className="text-xs text-zinc-400">
                Ukończono: <strong className="text-zinc-100">{completedCount}/{exercises.length}</strong>
              </span>
            </div>

            <div className="space-y-3">
              {exercises.map((ex, idx) => {
                const sug = getSuggestion(ex);
                const plateau = isPlateau(ex.id);
                const done = !!doneMap[ex.id];
                return (
                  <div
                    key={ex.id}
                    className={`rounded-2xl border p-4 transition ${
                      done ? 'bg-emerald-950/20 border-emerald-700/50' : 'bg-zinc-900/70 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-zinc-500">0{idx + 1}</span>
                          <h3 className="font-semibold text-base">{ex.name}</h3>
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          {ex.sets} serie • {ex.minReps}–{ex.maxReps} powt. • <span className="text-emerald-400">{sug.note}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDoneMap((d) => ({ ...d, [ex.id]: !done }));
                          if (!done) startRest(ex.restSec || 120);
                        }}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold border ${
                          done
                            ? 'bg-emerald-500 text-zinc-950 border-emerald-500'
                            : 'bg-zinc-800 text-zinc-200 border-zinc-700 hover:bg-zinc-700'
                        }`}
                      >
                        {done ? 'Gotowe' : 'Seria / Przerwa'}
                      </button>
                    </div>

                    {plateau && (
                      <div className="mt-2.5 flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        Stagnacja w 3 ostatnich logach — rozważ deload lub zmianę wariantu.
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <label className="text-xs text-zinc-400">
                        Ciężar (kg)
                        <input
                          type="number"
                          step="0.5"
                          placeholder={String(sug.baseWeight)}
                          value={draftWeight[ex.id] ?? ''}
                          onChange={(e) => setDraftWeight((p) => ({ ...p, [ex.id]: e.target.value }))}
                          className="mt-1 w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 outline-none"
                        />
                      </label>
                      <label className="text-xs text-zinc-400">
                        Powtórzenia
                        <input
                          type="number"
                          min="1"
                          max="40"
                          placeholder={String(sug.baseReps)}
                          value={draftReps[ex.id] ?? ''}
                          onChange={(e) => setDraftReps((p) => ({ ...p, [ex.id]: e.target.value }))}
                      className="mt-1 w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 outline-none"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-zinc-950 font-bold py-3.5 text-sm hover:bg-emerald-400"
        >
          <CheckCircle2 className="w-4 h-4" /> Zapisz trening Plan {planKey}
        </button>
      </form>
    )}

    {tab === 'body' && (
      <div className="space-y-4">
        <form onSubmit={saveMeasurement} className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="number"
            step="0.1"
            placeholder="Waga (kg)"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm"
          />
          <input
            type="number"
            step="0.5"
            placeholder="Talia (cm)"
            value={waistCm}
            onChange={(e) => setWaistCm(e.target.value)}
            className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm"
          />
          <select
            value={goalMode}
            onChange={(e) => setGoalMode(e.target.value)}
            className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm"
          >
            <option value="bulk">Masa</option>
            <option value="recomp">Rekompozycja</option>
            <option value="cut">Redukcja</option>
          </select>
          <button type="submit" className="rounded-xl bg-emerald-500 text-zinc-950 font-semibold py-2.5 text-sm hover:bg-emerald-400">
            Dodaj wpis
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <MiniLineChart points={weightSeries} label="Trend wagi" unit="kg" stroke="#34d399" />
          <MiniLineChart points={waistSeries} label="Trend talii" unit="cm" stroke="#38bdf8" />
        </div>

        <div className="space-y-2">
          {state.measurements.length === 0 ? (
            <p className="text-sm text-zinc-500">Brak zapisanych pomiarów.</p>
          ) : (
            state.measurements.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl bg-zinc-900/60 border border-zinc-800 px-4 py-3 text-sm">
                <span className="text-zinc-400">{m.date}</span>
                <span>
                  Waga: <strong>{m.weight ?? '—'} kg</strong> • Talia: <strong>{m.waist ?? '—'} cm</strong>
                </span>
                <span className="text-xs uppercase rounded-lg bg-zinc-800 px-2 py-1 text-zinc-300">{m.goalMode}</span>
              </div>
            ))
          )}
        </div>
      </div>
    )}

    {tab === 'history' && (
      <div className="space-y-4">
        <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-300">Wykres ciężaru wybranego ćwiczenia</span>
            <select
              value={selectedChartEx}
              onChange={(e) => setSelectedChartEx(e.target.value)}
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-1.5 text-xs"
            >
              {allExercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>
          <MiniLineChart
            points={(() => {
              const rows = [];
              for (const s of [...state.sessions].reverse()) {
                const entry = (s.entries || []).find((e) => e.id === selectedChartEx);
                if (entry) rows.push({ label: s.date, value: entry.weight });
              }
              return rows;
            })()}
            label="Obciążenie (kg)"
            unit="kg"
            stroke="#a78bfa"
          />
        </div>

        <div className="space-y-3">
          {state.sessions.length === 0 ? (
            <p className="text-sm text-zinc-500">Brak zapisanych treningów.</p>
          ) : (
            state.sessions.map((s) => (
              <div key={s.id} className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm">Plan {s.plan}</span>
                  <span className="text-xs text-zinc-400">{s.date}</span>
                </div>
                <ul className="space-y-1 text-sm text-zinc-300">
                  {(s.entries || []).map((e) => (
                    <li key={e.id} className="flex justify-between">
                      <span>{e.name}</span>
                      <span className="font-mono text-emerald-400">{e.weight} kg × {e.reps}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </div>
    )}

    {tab === 'edit' && (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {['A', 'B'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setPlanKey(k)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold border ${
                  planKey === k ? 'bg-zinc-100 text-zinc-950 border-zinc-100' : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                }`}
              >
                Edytuj Plan {k}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={resetDefaultPlans}
            className="text-xs text-zinc-400 hover:text-zinc-200 underline"
          >
            Przywróć domyślne
          </button>
        </div>

        <form onSubmit={addExercise} className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 space-y-3">
          <input
            type="text"
            placeholder="Nazwa ćwiczenia..."
            value={newEx.name}
            onChange={(e) => setNewEx((p) => ({ ...p, name: e.target.value }))}
            className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <label className="text-[11px] text-zinc-400">
              Serie
              <input
                type="number"
                min="1"
                max="10"
                value={newEx.sets}
                onChange={(e) => setNewEx((p) => ({ ...p, sets: e.target.value }))}
                className="mt-1 w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100"
              />
            </label>
            <label className="text-[11px] text-zinc-400">
              Min powt.
              <input
                type="number"
                min="1"
                max="50"
                value={newEx.minReps}
                onChange={(e) => setNewEx((p) => ({ ...p, minReps: e.target.value }))}
                className="mt-1 w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100"
              />
            </label>
            <label className="text-[11px] text-zinc-400">
              Max powt.
              <input
                type="number"
                min="1"
                max="50"
                value={newEx.maxReps}
                onChange={(e) => setNewEx((p) => ({ ...p, maxReps: e.target.value }))}
                className="mt-1 w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100"
              />
            </label>
            <label className="text-[11px] text-zinc-400">
              Baza kg
              <input
                type="number"
                step="0.5"
                value={newEx.targetWeight}
                onChange={(e) => setNewEx((p) => ({ ...p, targetWeight: e.target.value }))}
                className="mt-1 w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100"
              />
            </label>
            <button
              type="submit"
              className="self-end inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 text-zinc-950 font-semibold py-2 px-3 text-sm hover:bg-emerald-400"
            >
              <Plus className="w-4 h-4" /> Dodaj
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {exercises.map((ex) => (
            <div key={ex.id} className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-medium text-sm">{ex.name}</div>
                <button type="button" onClick={() => removeExercise(ex.id)} className="text-zinc-500 hover:text-rose-400 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <label className="text-[11px] text-zinc-400">
                  Serie
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={ex.sets}
                    onChange={(e) => updateExercise(ex.id, { sets: Math.max(1, Number(e.target.value) || 1) })}
                    className="mt-1 w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs text-zinc-100"
                  />
                </label>
                <label className="text-[11px] text-zinc-400">
                  Min
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={ex.minReps}
                    onChange={(e) => updateExercise(ex.id, { minReps: Math.max(1, Number(e.target.value) || 1) })}
                    className="mt-1 w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs text-zinc-100"
                  />
                </label>
                <label className="text-[11px] text-zinc-400">
                  Max
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={ex.maxReps}
                    onChange={(e) => updateExercise(ex.id, { maxReps: Math.max(ex.minReps, Number(e.target.value) || ex.minReps) })}
                    className="mt-1 w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs text-zinc-100"
                  />
                </label>
                <label className="text-[11px] text-zinc-400">
                  Baza kg
                  <input
                    type="number"
                    step="0.5"
                    value={ex.targetWeight}
                    onChange={(e) => updateExercise(ex.id, { targetWeight: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs text-zinc-100"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
</div>
);
}
