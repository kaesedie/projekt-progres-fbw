import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Dumbbell,
  BookOpen,
  Target,
  History,
  Play,
  Pause,
  RotateCcw,
  Check,
  AlertTriangle,
  Clock,
  Zap,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Plus,
  Flame,
  Scale,
  Ruler,
  CheckCircle2,
  Circle,
  Info,
  ShieldAlert
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, addDoc, onSnapshot } from 'firebase/firestore';

// --- KONFIGURACJA FIREBASE ---
const firebaseConfig = JSON.parse(
  typeof __firebase_config !== "undefined" ? __firebase_config : "{}"
);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'projekt-progres-fbw';

// --- DANE TRENINGOWE (MEZOCYKL 2) ---
const INITIAL_PLANS = {
  A: [
    {
      id: 'a1',
      order: '1',
      name: 'Przysiad ze sztangą',
      equipment: 'Sztanga',
      sets: 3,
      repRange: '6-8',
      minReps: 6,
      maxReps: 8,
      tempo: '3010',
      rir: '1-2',
      restSec: 150,
      restLabel: '2,5 min',
      increment: 2.5,
      type: 'barbell',
      isArmSS: false,
      locked: true,
      defaultWeight: 42.5,
      defaultReps: 6,
      lastLogSummary: '40 kg (3×8)',
      suggestedNote: '42,5 kg × 6 (po zaliczeniu 3×8 na 40 kg)',
      note: ''
    },
    {
      id: 'a2',
      order: '2',
      name: 'Wyciskanie sztangi leżąc',
      equipment: 'Sztanga (płaska)',
      sets: 3,
      repRange: '6-8',
      minReps: 6,
      maxReps: 8,
      tempo: '2010',
      rir: '1-2',
      restSec: 120,
      restLabel: '2 min',
      increment: 2.5,
      type: 'barbell',
      isArmSS: false,
      locked: true,
      defaultWeight: 55,
      defaultReps: 6,
      lastLogSummary: '52,5 kg (3×8)',
      suggestedNote: '55 kg × 6 (po zaliczeniu 3×8 na 52,5 kg)',
      note: ''
    },
    {
      id: 'a3',
      order: '3',
      name: 'Wiosłowanie maszyną (podparcie klatki)',
      equipment: 'Maszyna ze stosem',
      sets: 3,
      repRange: '6-12',
      minReps: 6,
      maxReps: 12,
      tempo: '2110',
      rir: '1-2',
      restSec: 120,
      restLabel: '2 min',
      increment: 2.5,
      type: 'machine_jump',
      isArmSS: false,
      locked: true,
      defaultWeight: 70,
      defaultReps: 6,
      lastLogSummary: '70 kg (3×6)',
      suggestedNote: '70 kg × 7+ (stos >50 kg skacze co 10 kg)',
      note: 'Stos >50 kg skacze co 10 kg: ciągnij do 3×11-12, użyj nakładki +2,5/5 kg lub zmień tempo na 3210.'
    },
    {
      id: 'a4a',
      order: '4A (SS)',
      name: 'Uginanie podudzi',
      equipment: 'Maszyna (leżąc/siedząc)',
      sets: 3,
      repRange: '10-12',
      minReps: 10,
      maxReps: 12,
      tempo: '3011',
      rir: '1',
      restSec: 15,
      restLabel: '15 s → 4B',
      increment: 2.5,
      type: 'calibration',
      isArmSS: false,
      locked: true,
      defaultWeight: 25,
      defaultReps: 10,
      lastLogSummary: 'Tryb kalibracji',
      suggestedNote: 'Dobierz ciężar pod RIR 1 (10-12 powt.)',
      note: 'Obowiązkowe — ochrona kolan przed przeciążeniem. Nigdy nie wypada z planu.'
    },
    {
      id: 'a4b',
      order: '4B (SS)',
      name: 'Wznosy hantli bokiem',
      equipment: 'Hantle',
      sets: 3,
      repRange: '12-15',
      minReps: 12,
      maxReps: 15,
      tempo: '2011',
      rir: '1',
      restSec: 75,
      restLabel: '60-75 s po parze',
      increment: 1,
      type: 'dumbbell',
      isArmSS: false,
      locked: false,
      defaultWeight: 6,
      defaultReps: 12,
      lastLogSummary: '6-7 kg (korekta z 9 kg)',
      suggestedNote: '6-7 kg × 12-15 (zero szarpania)',
      note: 'Zakaz ego-liftingu i szarpania kapturem. Pełna kontrola i pauza na górze.'
    },
    {
      id: 'a5a',
      order: '5A (SS)',
      name: 'Triceps',
      equipment: 'Hantle (wariant: wyciąg)',
      sets: 3,
      repRange: '10-12',
      minReps: 10,
      maxReps: 12,
      tempo: '2010',
      rir: '1',
      restSec: 15,
      restLabel: '15 s → 5B',
      increment: 1,
      type: 'dumbbell',
      isArmSS: true,
      locked: false,
      defaultWeight: 9,
      defaultReps: 10,
      lastLogSummary: '9 kg (podbite do 3 serii)',
      suggestedNote: '9 kg × 10-12',
      note: 'W trybie awaryjnym: 2 serie.'
    },
    {
      id: 'a5b',
      order: '5B (SS)',
      name: 'Biceps z supinacją',
      equipment: 'Hantle',
      sets: 3,
      repRange: '10-12',
      minReps: 10,
      maxReps: 12,
      tempo: '2011',
      rir: '1',
      restSec: 60,
      restLabel: '60 s po parze',
      increment: 1,
      type: 'dumbbell',
      isArmSS: true,
      locked: false,
      defaultWeight: 13,
      defaultReps: 10,
      lastLogSummary: '13 kg (podbite do 3 serii)',
      suggestedNote: '13 kg × 10-12',
      note: 'W trybie awaryjnym: 2 serie.'
    },
    {
      id: 'a6',
      order: '6',
      name: 'Brzuch (Kura Workout)',
      equipment: 'Masa ciała',
      sets: 1,
      repRange: '1 obwód',
      minReps: 1,
      maxReps: 1,
      tempo: 'Kontrola',
      rir: '1',
      restSec: 0,
      restLabel: 'Opcjonalnie w domu',
      increment: 0,
      type: 'bodyweight',
      isArmSS: false,
      locked: false,
      defaultWeight: 0,
      defaultReps: 1,
      lastLogSummary: '1 obwód',
      suggestedNote: 'Możesz odhaczyć wieczorem w domu',
      note: 'Jeśli rano brakuje 5 minut, zrób wieczorem w domu.'
    }
  ],
  B: [
    {
      id: 'b1',
      order: '1',
      name: 'Przysiad bułgarski',
      equipment: 'Hantle',
      sets: 3,
      repRange: '8-10 / noga',
      minReps: 8,
      maxReps: 10,
      tempo: '2010',
      rir: '1-2',
      restSec: 90,
      restLabel: '45 s noga / 90 s runda',
      increment: 1,
      type: 'dumbbell',
      isArmSS: false,
      locked: true,
      defaultWeight: 6,
      defaultReps: 8,
      lastLogSummary: '6 kg (3×8)',
      suggestedNote: '6 kg × 9-10 lub wejście na 7-8 kg',
      note: 'Zachowaj pełną kontrolę fazy ekscentrycznej (ochrona przyczepów).'
    },
    {
      id: 'b2',
      order: '2',
      name: 'Podciąganie nachwytem',
      equipment: 'Drążek',
      sets: 3,
      repRange: 'max (cel 10)',
      minReps: 6,
      maxReps: 10,
      tempo: '2110',
      rir: '1-2',
      restSec: 120,
      restLabel: '2 min',
      increment: 2.5,
      type: 'pullup',
      isArmSS: false,
      locked: true,
      defaultWeight: 0,
      defaultReps: 9,
      lastLogSummary: '9, 9, 7 (25 powt.)',
      suggestedNote: 'Pobij sumę 25 powt. (po 3×10 dopinasz +2,5-5 kg)',
      note: 'Bijesz sumę powtórzeń z 3 serii. Po zaliczeniu 3×10 dopinasz pas (+2,5-5 kg) i schodzisz na 3×6-8.'
    },
    {
      id: 'b3',
      order: '3',
      name: 'Wyciskanie żołnierskie (OHP)',
      equipment: 'Hantle',
      sets: 3,
      repRange: '6-8',
      minReps: 6,
      maxReps: 8,
      tempo: '2010',
      rir: '1-2',
      restSec: 120,
      restLabel: '2 min',
      increment: 1,
      type: 'dumbbell',
      isArmSS: false,
      locked: true,
      defaultWeight: 16,
      defaultReps: 6,
      lastLogSummary: '15 kg (3×8)',
      suggestedNote: '16 kg × 6 (po zaliczeniu 3×8 na 15 kg)',
      note: ''
    },
    {
      id: 'b4',
      order: '4',
      name: 'Wyciskanie na klatkę skośne',
      equipment: 'Maszyna (Technogym Chest Incline)',
      sets: 3,
      repRange: '8-10',
      minReps: 8,
      maxReps: 10,
      tempo: '2010',
      rir: '1-2',
      restSec: 120,
      restLabel: '2 min',
      increment: 2.5,
      type: 'machine',
      isArmSS: false,
      locked: true,
      defaultWeight: 45,
      defaultReps: 8,
      lastLogSummary: '45 kg',
      suggestedNote: '45 kg × 9-10 lub 47,5-50 kg',
      note: ''
    },
    {
      id: 'b5a',
      order: '5A (SS)',
      name: 'Face Pull z rotacją zewn.',
      equipment: 'Brama (lina)',
      sets: 3,
      repRange: '12-15',
      minReps: 12,
      maxReps: 15,
      tempo: '2111',
      rir: '1',
      restSec: 15,
      restLabel: '15 s → 5B',
      increment: 1,
      type: 'cable',
      isArmSS: false,
      locked: false,
      defaultWeight: 9,
      defaultReps: 12,
      lastLogSummary: '9-10 kg (korekta z 12,5 kg)',
      suggestedNote: '9-10 kg × 12-15 (ta sama lina co 5B)',
      note: 'Zero ego-liftingu. Przekładasz tylko zawleczkę dla 5B.'
    },
    {
      id: 'b5b',
      order: '5B (SS)',
      name: 'Allachy klęcząc (Cable Crunch)',
      equipment: 'Brama (ta sama lina)',
      sets: 3,
      repRange: '10-15',
      minReps: 10,
      maxReps: 15,
      tempo: '2011',
      rir: '1',
      restSec: 60,
      restLabel: '60 s po parze',
      increment: 2.5,
      type: 'calibration',
      isArmSS: false,
      locked: false,
      defaultWeight: 20,
      defaultReps: 10,
      lastLogSummary: 'Tryb kalibracji',
      suggestedNote: 'Dobierz ciężar pod RIR 1 (10-15 powt.)',
      note: 'Nowe ćwiczenie — kalibracja na pierwszych sesjach.'
    },
    {
      id: 'b6a',
      order: '6A (SS)',
      name: 'Biceps na bramie',
      equipment: 'Brama (wyciąg dolny)',
      sets: 3,
      repRange: '8-10',
      minReps: 8,
      maxReps: 10,
      tempo: '2010',
      rir: '1',
      restSec: 15,
      restLabel: '15 s → 6B',
      increment: 2.5,
      type: 'calibration',
      isArmSS: true,
      locked: false,
      defaultWeight: 15,
      defaultReps: 8,
      lastLogSummary: 'Tryb kalibracji',
      suggestedNote: 'Dobierz ciężar pod RIR 1 (8-10 powt.)',
      note: 'W trybie awaryjnym: 2 serie.'
    },
    {
      id: 'b6b',
      order: '6B (SS)',
      name: 'Triceps na bramie',
      equipment: 'Brama (wyciąg górny)',
      sets: 3,
      repRange: '10-12',
      minReps: 10,
      maxReps: 12,
      tempo: '2010',
      rir: '1',
      restSec: 60,
      restLabel: '60 s po parze',
      increment: 2.5,
      type: 'calibration',
      isArmSS: true,
      locked: false,
      defaultWeight: 15,
      defaultReps: 10,
      lastLogSummary: 'Tryb kalibracji',
      suggestedNote: 'Dobierz ciężar pod RIR 1 (10-12 powt.)',
      note: 'W trybie awaryjnym: 2 serie.'
    }
  ]
};

const MACROCYCLE_PHASES = [
  {
    id: 0,
    title: '0. Adaptacja i rekompozycja',
    dates: '21.10 – 27.12.2026',
    status: 'completed',
    desc: '8 tyg. + 1 tydz. deloadu. Nauka techniki, adaptacja ścięgien, redukcja pasa (~87 → 84,5 cm).',
    details: 'RIR 2-3 • 2 serie na ramiona • Deficyt ~2250 kcal'
  },
  {
    id: 1,
    title: '1. Czysta baza mięśniowa (Mezocykl 2)',
    dates: '28.12.2026 – 21.03.2027 (12 tyg.)',
    status: 'active',
    desc: 'Checkpoint wiosenny: waga 68,5-69,0 kg (+0,15-0,25 kg/tydz.), pas ≤ 86,0 cm, BF ~11,5-12,5%, SMI ≥ 9,0.',
    details: 'RIR 1-2 (izolacje 1) • Ramiona 3 serie • Asymetryczna nadwyżka'
  },
  {
    id: 2,
    title: '2. Dobicie masy (Clean Bulk)',
    dates: 'Kwiecień – połowa maja 2027',
    status: 'upcoming',
    desc: 'Utrwalenie siły i nowej tkanki mięśniowej przed sezonem letnim.',
    details: 'Lekka nadwyżka (+200-300 kcal) lub utrzymanie przy pasie ~86 cm'
  },
  {
    id: 3,
    title: '3. Letni minicut',
    dates: 'Koniec maja – czerwiec 2027 (4-5 tyg.)',
    status: 'upcoming',
    desc: 'Docięta sylwetka na lato i czerwcowy wyjazd, następnie utrzymanie latem.',
    details: 'Krótki konkretny deficyt • Priorytet: utrzymanie ciężarów roboczych'
  },
  {
    id: 4,
    title: '4. Finał pod Tajlandię',
    dates: 'Wrzesień – grudzień 2027',
    status: 'upcoming',
    desc: 'Maksymalna forma na wylot: szerokość/grubość pleców i barków + niski BF%.',
    details: '8-10 tyg. nadwyżki → 4-6 tyg. finalnej redukcji'
  }
];

const STRENGTH_CHECKPOINTS = [
  { name: 'Przysiad ze sztangą', target: '75–85 kg × 6-8', start: '40 kg', icon: '🦵' },
  { name: 'Wyciskanie leżąc (ławka)', target: '70–75 kg × 6-8', start: '52,5 kg', icon: '🏋️' },
  { name: 'Podciąganie nachwytem', target: '12–15 powt. (lub +10 kg)', start: '9,9,7', icon: '💪' },
  { name: 'OHP (barki)', target: '22–24 kg hantle (45–50 kg sztanga)', start: '15 kg', icon: '🔥' },
  { name: 'Wiosłowanie maszyną', target: '65–75 kg × 8 (z pauzą 1 s)', start: '70 kg × 6', icon: '🚣' }
];

// --- POMOCNICZY DŹWIĘK TIMERA (Web Audio API) ---
function playTimerBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (e) {
    // Ignoruj błędy audio w przeglądarce
  }
}

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('trening'); // trening | plan | cele | historia
  const [selectedPlan, setSelectedPlan] = useState('A');
  const [emergencyMode, setEmergencyMode] = useState(false);

  // Dane z Firestore
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [measurements, setMeasurements] = useState([
    { id: 'init', date: '2026-12-28', weight: 67.0, waist: 84.5, note: 'Punkt wyjścia (WHtR 0,491)' }
  ]);

  // Stan bieżącej sesji treningowej
  const [sessionSets, setSessionSets] = useState({});
  const [sessionStartTime, setSessionStartTime] = useState(Date.now());
  const [sessionElapsedSec, setSessionElapsedSec] = useState(0);
  const [expandedInfo, setExpandedInfo] = useState({});
  const [toastMsg, setToastMsg] = useState(null);

  // Timer przerw
  const [restTimeLeft, setRestTimeLeft] = useState(0);
  const [restDuration, setRestDuration] = useState(90);
  const [restRunning, setRestRunning] = useState(false);
  const [timerExpanded, setTimerExpanded] = useState(false);

  // Formularz pomiarów (Cele i Fazy)
  const [newWeight, setNewWeight] = useState('');
  const [newWaist, setNewWaist] = useState('');
  const [dailyChecks, setDailyChecks] = useState({
    steps: false,
    creatine: false,
    vitD: false,
    magnesium: false,
    preWorkout: false
  });

  // --- AUTORYZACJA FIREBASE (RULE 3) ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Błąd autoryzacji Firebase:', err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // --- SUBSKRYPCJA DANYCH FIRESTORE (RULE 1 & 2) ---
  useEffect(() => {
    if (!user) return;

    const workoutsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'workouts');
    const unsubWorkouts = onSnapshot(
      workoutsRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        setWorkoutHistory(list);
      },
      (err) => console.error('Błąd pobierania treningów:', err)
    );

    const measRef = collection(db, 'artifacts', appId, 'users', user.uid, 'measurements');
    const unsubMeas = onSnapshot(
      measRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (list.length > 0) {
          list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          setMeasurements(list);
        }
      },
      (err) => console.error('Błąd pobierania pomiarów:', err)
    );

    return () => {
      unsubWorkouts();
      unsubMeas();
    };
  }, [user]);

  // --- STOPER SESJI (CEL: 60-65 MIN, LIMIT: 70 MIN) ---
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionElapsedSec(Math.floor((Date.now() - sessionStartTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionStartTime]);

  // --- LOGIKA MINUTNIKA PRZERW ---
  useEffect(() => {
    if (!restRunning) return;
    if (restTimeLeft <= 0) {
      setRestRunning(false);
      playTimerBeep();
      showToast('Przerwa zakończona! Czas na serię.');
      return;
    }
    const timer = setTimeout(() => {
      setRestTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [restRunning, restTimeLeft]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const startRestTimer = (seconds) => {
    if (!seconds || seconds <= 0) return;
    setRestDuration(seconds);
    setRestTimeLeft(seconds);
    setRestRunning(true);
    setTimerExpanded(true);
  };

  // --- SILNIK PODWÓJNEJ PROGRESJI (DOUBLE PROGRESSION) ---
  const getSuggestionForExercise = (ex) => {
    // Szukaj ostatniego wystąpienia tego ćwiczenia w historii
    const lastWorkout = workoutHistory.find(
      (w) => w.exercises && w.exercises.some((e) => e.id === ex.id)
    );
    if (!lastWorkout) {
      return {
        weight: ex.defaultWeight,
        reps: ex.defaultReps,
        badge: ex.type === 'calibration' ? 'Kalibracja' : ex.lastLogSummary,
        text: ex.suggestedNote,
        isUpgrade: ex.id === 'a1' || ex.id === 'a2' || ex.id === 'b3'
      };
    }

    const lastEx = lastWorkout.exercises.find((e) => e.id === ex.id);
    const workingSets = (lastEx.sets || []).filter((s) => s.completed);
    if (workingSets.length === 0) {
      return {
        weight: ex.defaultWeight,
        reps: ex.defaultReps,
        badge: ex.lastLogSummary,
        text: ex.suggestedNote,
        isUpgrade: false
      };
    }

    const lastWeight = Number(workingSets[0].weight) || 0;
    const allHitMax =
      ex.maxReps > 1 && workingSets.every((s) => Number(s.reps) >= ex.maxReps);
    const totalReps = workingSets.reduce((acc, s) => acc + (Number(s.reps) || 0), 0);

    if (ex.type === 'pullup') {
      if (allHitMax && workingSets.length >= 3) {
        return {
          weight: lastWeight + 2.5,
          reps: 6,
          badge: `Ostatnio: ${workingSets.map((s) => s.reps).join(', ')} (${totalReps})`,
          text: `Dodaj +2,5 kg na pas i zrób 3×6-8!`,
          isUpgrade: true
        };
      }
      return {
        weight: lastWeight,
        reps: Math.min(10, Math.round(totalReps / workingSets.length) + 1),
        badge: `Ostatnio: ${workingSets.map((s) => s.reps).join(', ')} (${totalReps})`,
        text: `Pobij sumę ${totalReps} powt.`,
        isUpgrade: false
      };
    }

    if (ex.type === 'machine_jump') {
      if (allHitMax) {
        return {
          weight: lastWeight,
          reps: 12,
          badge: `Ostatnio: ${lastWeight} kg (${workingSets.length}×${ex.maxReps})`,
          text: `Użyj nakładki +2,5/5 kg, zmień tempo na 3210 lub wejdź na ${lastWeight + 10} kg × 6`,
          isUpgrade: true
        };
      }
      const nextReps = Math.min(ex.maxReps, Number(workingSets[0].reps) + 1);
      return {
        weight: lastWeight,
        reps: nextReps,
        badge: `Ostatnio: ${lastWeight} kg (${workingSets.map((s) => s.reps).join(', ')})`,
        text: `Zostań na ${lastWeight} kg — walcz o ${nextReps} powt.`,
        isUpgrade: false
      };
    }

    if (allHitMax && ex.increment > 0) {
      const nextWeight = +(lastWeight + ex.increment).toFixed(1);
      return {
        weight: nextWeight,
        reps: ex.minReps,
        badge: `Ostatnio: ${lastWeight} kg (${workingSets.length}×${ex.maxReps})`,
        text: `Progres! Wejdź na ${nextWeight} kg × ${ex.minReps}`,
        isUpgrade: true
      };
    }

    const avgReps = Math.min(
      ex.maxReps,
      Math.max(ex.minReps, Number(workingSets[0].reps) || ex.minReps)
    );
    return {
      weight: lastWeight,
      reps: avgReps,
      badge: `Ostatnio: ${lastWeight} kg (${workingSets.map((s) => s.reps).join(', ')})`,
      text: `Zostań na ${lastWeight} kg i dołóż powtórzenia`,
      isUpgrade: false
    };
  };

  // Inicjalizacja lub odświeżenie serii przy zmianie planu lub trybu awaryjnego
  useEffect(() => {
    const planExercises = INITIAL_PLANS[selectedPlan];
    setSessionSets((prev) => {
      const next = { ...prev };
      planExercises.forEach((ex) => {
        const targetCount = emergencyMode && ex.isArmSS ? 2 : ex.sets;
        const suggestion = getSuggestionForExercise(ex);
        const existing = next[ex.id] || [];
        if (existing.length !== targetCount) {
          const updated = [];
          for (let i = 0; i < targetCount; i++) {
            updated.push(
              existing[i] || {
                weight: suggestion.weight,
                reps: suggestion.reps,
                completed: false
              }
            );
          }
          next[ex.id] = updated;
        }
      });
      return next;
    });
  }, [selectedPlan, emergencyMode, workoutHistory.length]);

  const updateSetField = (exId, idx, field, value) => {
    setSessionSets((prev) => {
      const list = [...(prev[exId] || [])];
      list[idx] = { ...list[idx], [field]: value };
      return { ...prev, [exId]: list };
    });
  };

  const toggleSetComplete = (ex, idx) => {
    const current = sessionSets[ex.id]?.[idx]?.completed;
    updateSetField(ex.id, idx, 'completed', !current);
    if (!current && ex.restSec > 0) {
      startRestTimer(ex.restSec);
    }
  };

  const handleFinishWorkout = async () => {
    const planExercises = INITIAL_PLANS[selectedPlan];
    let totalVolume = 0;
    let totalSetsCompleted = 0;

    const loggedExercises = planExercises.map((ex) => {
      const sets = (sessionSets[ex.id] || []).map((s) => {
        if (s.completed) {
          totalSetsCompleted += 1;
          totalVolume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        }
        return {
          weight: Number(s.weight) || 0,
          reps: Number(s.reps) || 0,
          completed: Boolean(s.completed)
        };
      });
      return { id: ex.id, name: ex.name, sets };
    });

    if (totalSetsCompleted === 0) {
      showToast('Odhacz przynajmniej jedną serię przed zapisem!');
      return;
    }

    const durationMin = Math.max(1, Math.round(sessionElapsedSec / 60));
    const newWorkout = {
      plan: selectedPlan,
      date: new Date().toLocaleDateString('pl-PL'),
      timestamp: Date.now(),
      durationMin,
      emergencyMode,
      totalSetsCompleted,
      totalVolume: Math.round(totalVolume),
      exercises: loggedExercises
    };

    if (user) {
      try {
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'workouts'), newWorkout);
        showToast(`Trening Plan ${selectedPlan} zapisany w chmurze!`);
      } catch (err) {
        console.error('Błąd zapisu treningu:', err);
        showToast('Błąd zapisu. Spróbuj ponownie.');
      }
    } else {
      setWorkoutHistory((prev) => [{ id: Date.now().toString(), ...newWorkout }, ...prev]);
      showToast(`Trening Plan ${selectedPlan} zapisany lokalnie!`);
    }

    // Zresetuj stoper i przełącz sugerowany plan na kolejny
    setSessionStartTime(Date.now());
    setSessionElapsedSec(0);
    setRestRunning(false);
    setSelectedPlan((p) => (p === 'A' ? 'B' : 'A'));
    setActiveTab('historia');
  };

  // --- ZAPIS POMIARU WAGI I PASA ---
  const handleAddMeasurement = async (e) => {
    e.preventDefault();
    const w = parseFloat(newWeight.replace(',', '.'));
    const wa = parseFloat(newWaist.replace(',', '.'));
    if (isNaN(w) || isNaN(wa)) {
      showToast('Wpisz poprawne wartości wagi i pasa.');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    const entry = { date: today, weight: w, waist: wa, timestamp: Date.now() };
    if (user) {
      try {
        await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'measurements'), entry);
        showToast('Pomiar zapisany!');
      } catch (err) {
        console.error('Błąd zapisu pomiaru:', err);
      }
    } else {
      setMeasurements((prev) => [{ id: Date.now().toString(), ...entry }, ...prev]);
    }
    setNewWeight('');
    setNewWaist('');
  };

  // Bezpiecznik antropometryczny: 2 kolejne pomiary > 86.0 cm
  const waistAlertTriggered = useMemo(() => {
    if (measurements.length < 2) return false;
    return Number(measurements[0].waist) > 86.0 && Number(measurements[1].waist) > 86.0;
  }, [measurements]);

  // Format czasu
  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentPlanExercises = INITIAL_PLANS[selectedPlan];
  const sessionMinutes = Math.floor(sessionElapsedSec / 60);
  const completedSetsCount = currentPlanExercises.reduce((acc, ex) => {
    const sets = sessionSets[ex.id] || [];
    return acc + sets.filter((s) => s.completed).length;
  }, 0);
  const totalSetsCount = currentPlanExercises.reduce(
    (acc, ex) => acc + (emergencyMode && ex.isArmSS ? 2 : ex.sets),
    0
  );
  const progressPct = totalSetsCount > 0 ? Math.round((completedSetsCount / totalSetsCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row font-sans selection:bg-emerald-500/30">
      {/* TOAST NOTIFICATION */}
      {toastMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 rounded-2xl shadow-2xl text-sm font-medium flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* SIDEBAR NA DESKTOPIE */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-zinc-900/80 border-r border-zinc-800/80 p-4">
        <div className="flex items-center gap-3 px-2 mb-8 mt-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight text-white">Projekt Progres</h1>
            <p className="text-xs text-zinc-400">FBW Tracker • Mezocykl 2</p>
          </div>
        </div>

        <nav className="space-y-1.5 flex-1">
          {[
            { id: 'trening', label: 'Trening', icon: Dumbbell },
            { id: 'plan', label: 'Plan i Progresja', icon: BookOpen },
            { id: 'cele', label: 'Cele i Fazy', icon: Target },
            { id: 'historia', label: 'Historia', icon: History }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                    : 'text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-200 border border-transparent'
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800/80 text-xs text-zinc-400">
          <div className="flex items-center justify-between mb-1">
            <span>Rotacja FBW 3x/tydz.</span>
            <span className="text-emerald-400 font-semibold">A / B / A</span>
          </div>
          <p className="text-zinc-500">Cel sesji: 60–65 min (limit 70 min)</p>
        </div>
      </aside>

      {/* GŁÓWNY OBSZAR TREŚCI */}
      <main className="flex-1 md:pl-64 pb-32 md:pb-12">
        <div className="max-w-3xl mx-auto px-4 pt-4 md:pt-8">
          {/* --- WIDOK 1: TRENING --- */}
          {activeTab === 'trening' && (
            <div className="space-y-4">
              {/* Nagłówek + przełącznik planu */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      Trening {selectedPlan === 'A' ? 'Plan A' : 'Plan B'}
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                        Mezocykl 2
                      </span>
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-zinc-500" />
                      <span className={sessionMinutes >= 65 ? 'text-amber-400 font-semibold' : ''}>
                        {formatTime(sessionElapsedSec)} / 65 min
                      </span>
                      <span className="text-zinc-600">•</span>
                      <span>
                        {completedSetsCount}/{totalSetsCount} serii ({progressPct}%)
                      </span>
                    </p>
                  </div>

                  {/* Przełącznik A / B */}
                  <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                    {['A', 'B'].map((p) => (
                      <button
                        key={p}
                        onClick={() => setSelectedPlan(p)}
                        className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${
                          selectedPlan === p
                            ? 'bg-emerald-500 text-zinc-950 shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pasek postępu */}
                <div className="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden mb-3">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {/* Tryb awaryjny */}
                <button
                  onClick={() => setEmergencyMode((prev) => !prev)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                    emergencyMode
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Zap className={`w-4 h-4 ${emergencyMode ? 'text-amber-400' : 'text-zinc-500'}`} />
                    Tryb awaryjny (brak czasu przed pracą)
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md font-bold ${
                      emergencyMode ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {emergencyMode ? 'WŁ.' : 'WYŁ.'}
                  </span>
                </button>
                {emergencyMode && (
                  <p className="text-[11px] text-amber-400/90 mt-2 px-1">
                    Superserie na ramiona skrócone z 3 do 2 serii. Boje główne i uginanie podudzi bez zmian (3 serie).
                  </p>
                )}
              </div>

              {/* Lista ćwiczeń */}
              <div className="space-y-3">
                {currentPlanExercises.map((ex) => {
                  const sets = sessionSets[ex.id] || [];
                  const suggestion = getSuggestionForExercise(ex);
                  const allDone = sets.length > 0 && sets.every((s) => s.completed);
                  const isInfoOpen = expandedInfo[ex.id];

                  return (
                    <div
                      key={ex.id}
                      className={`bg-zinc-900 border rounded-2xl p-4 transition-all ${
                        allDone ? 'border-emerald-500/40 bg-zinc-900/90' : 'border-zinc-800'
                      }`}
                    >
                      {/* Nagłówek ćwiczenia */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300">
                              {ex.order}
                            </span>
                            <h3 className="font-bold text-white text-base leading-snug">
                              {ex.name}
                            </h3>
                          </div>
                          <p className="text-xs text-zinc-400 mt-1">
                            {ex.equipment} • <span className="text-zinc-200">{ex.repRange}</span> • Tempo:{' '}
                            <span className="text-zinc-200 font-mono">{ex.tempo}</span> • RIR:{' '}
                            <span className="text-zinc-200">{ex.rir}</span>
                          </p>
                        </div>

                        {ex.note && (
                          <button
                            onClick={() =>
                              setExpandedInfo((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                            }
                            className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                            aria-label="Szczegóły ćwiczenia"
                          >
                            <Info className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Badge sugestii Double Progression */}
                      <div
                        className={`flex items-center gap-2 text-xs px-3 py-2 rounded-xl mb-3 border ${
                          suggestion.isUpgrade
                            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                            : ex.type === 'calibration'
                            ? 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                            : 'bg-zinc-950/70 border-zinc-800 text-zinc-300'
                        }`}
                      >
                        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                        <div className="truncate">
                          <span className="font-semibold">{suggestion.text}</span>
                          <span className="text-zinc-500 ml-1.5 hidden sm:inline">
                            ({suggestion.badge})
                          </span>
                        </div>
                      </div>

                      {/* Rozwijana notatka */}
                      {isInfoOpen && ex.note && (
                        <div className="text-xs text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-xl p-3 mb-3 leading-relaxed">
                          {ex.note}
                        </div>
                      )}

                      {/* Tabela serii */}
                      <div className="space-y-2">
                        <div className="grid grid-cols-12 text-[11px] font-medium text-zinc-500 px-1">
                          <span className="col-span-2">Seria</span>
                          <span className="col-span-4 text-center">Ciężar (kg)</span>
                          <span className="col-span-4 text-center">Powt.</span>
                          <span className="col-span-2 text-right">OK</span>
                        </div>

                        {sets.map((s, idx) => (
                          <div
                            key={idx}
                            className={`grid grid-cols-12 items-center gap-2 p-1.5 rounded-xl border transition-all ${
                              s.completed
                                ? 'bg-emerald-500/10 border-emerald-500/30'
                                : 'bg-zinc-950/60 border-zinc-800/80'
                            }`}
                          >
                            <div className="col-span-2 pl-2 text-sm font-bold text-zinc-400">
                              #{idx + 1}
                            </div>
                            <div className="col-span-4">
                              <input
                                type="number"
                                step="0.5"
                                inputMode="decimal"
                                value={s.weight}
                                onChange={(e) =>
                                  updateSetField(ex.id, idx, 'weight', e.target.value)
                                }
                                className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg py-2 px-2 text-center text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="col-span-4">
                              <input
                                type="number"
                                inputMode="numeric"
                                value={s.reps}
                                onChange={(e) =>
                                  updateSetField(ex.id, idx, 'reps', e.target.value)
                                }
                                className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg py-2 px-2 text-center text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="col-span-2 flex justify-end">
                              <button
                                onClick={() => toggleSetComplete(ex, idx)}
                                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 ${
                                  s.completed
                                    ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                                }`}
                              >
                                <Check className="w-5 h-5 stroke-[2.5]" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Stopka z przerwą */}
                      {ex.restSec > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
                          <span>Przerwa: {ex.restLabel}</span>
                          <button
                            onClick={() => startRestTimer(ex.restSec)}
                            className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            Start {ex.restSec}s
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Przycisk zakończenia treningu */}
              <button
                onClick={handleFinishWorkout}
                className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-zinc-950 font-bold text-base shadow-lg shadow-emerald-500/20 transition-all"
              >
                Zakończ i zapisz trening (Plan {selectedPlan})
              </button>
            </div>
          )}

          {/* --- WIDOK 2: PLAN I PROGRESJA --- */}
          {activeTab === 'plan' && (
            <div className="space-y-4">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                <h2 className="text-lg font-bold text-white mb-1">Zasady Podwójnej Progresji</h2>
                <p className="text-xs text-zinc-400 mb-3">
                  Model bazowy dla Mezocyklu 2 (FBW 3×/tydz., rotacja A/B/A → B/A/B).
                </p>
                <div className="space-y-2.5 text-sm text-zinc-300">
                  <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                    <span className="font-bold text-emerald-400">1. Sztanga (Przysiad, Ławka):</span>{' '}
                    Zostajesz na ciężarze i dokładasz powtórzenia. Po zaliczeniu 3×8 przy pełnym tempie i RIR 1-2 dodajesz{' '}
                    <span className="font-semibold text-white">+2,5 kg</span> i wracasz na 3×6.
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                    <span className="font-bold text-emerald-400">2. Hantle (OHP, Bułgary):</span>{' '}
                    Po zaliczeniu górnego limitu dodajesz <span className="font-semibold text-white">+1 kg</span> na hantlę.
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                    <span className="font-bold text-amber-400">3. Maszyna do wiosłowania (skok co 10 kg):</span>{' '}
                    Na 70 kg ciągniesz do 3×11-12, używasz nakładki +2,5/5 kg albo wydłużasz tempo do <span className="font-mono text-white">3210</span> zanim wejdziesz na 80 kg.
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                    <span className="font-bold text-emerald-400">4. Podciąganie nachwytem:</span>{' '}
                    Bijesz łączną sumę powtórzeń z 3 serii. Po zaliczeniu 3×10 dopinasz pas (<span className="font-semibold text-white">+2,5-5 kg</span>) i schodzisz na 3×6-8.
                  </div>
                </div>
              </div>

              {['A', 'B'].map((planKey) => (
                <div key={planKey} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                  <h3 className="font-bold text-white text-base mb-3">
                    Plan {planKey} — Mezocykl 2
                  </h3>
                  <div className="divide-y divide-zinc-800/80">
                    {INITIAL_PLANS[planKey].map((ex) => (
                      <div key={ex.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                        <div>
                          <div className="font-semibold text-zinc-100">
                            <span className="text-zinc-500 mr-1.5">{ex.order}.</span>
                            {ex.name}
                          </div>
                          <div className="text-xs text-zinc-400">
                            {ex.equipment} • Tempo {ex.tempo} • RIR {ex.rir}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-emerald-400">{ex.sets}× {ex.repRange}</div>
                          <div className="text-[11px] text-zinc-500">{ex.restLabel}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* --- WIDOK 3: CELE I FAZY --- */}
          {activeTab === 'cele' && (
            <div className="space-y-4">
              {/* Alert Bezpiecznik Antropometryczny */}
              {waistAlertTriggered && (
                <div className="bg-amber-500/15 border border-amber-500/50 rounded-2xl p-4 flex items-start gap-3">
                  <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-amber-300 text-sm">
                      Bezpiecznik antropometryczny aktywny!
                    </h3>
                    <p className="text-xs text-amber-200/90 mt-1">
                      Obwód pasa przekroczył 86,0 cm w dwa kolejne pomiary. Zetnij weekendowy bufor kaloryczny o 200–300 kcal.
                    </p>
                  </div>
                </div>
              )}

              {/* Punkt wyjścia & Pomiar */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-lg font-bold text-white">Pomiary (poniedziałek na czczo)</h2>
                    <p className="text-xs text-zinc-400">
                      Start (28.12.2026): 26M, 172 cm, 67,0 kg, pas 84,5 cm (WHtR 0,491)
                    </p>
                  </div>
                </div>

                <form onSubmit={handleAddMeasurement} className="grid grid-cols-12 gap-2 mb-4">
                  <div className="col-span-5 relative">
                    <Scale className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Waga (kg)"
                      value={newWeight}
                      onChange={(e) => setNewWeight(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-9 pr-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="col-span-5 relative">
                    <Ruler className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Pas (cm)"
                      value={newWaist}
                      onChange={(e) => setNewWaist(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-9 pr-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="col-span-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-xl flex items-center justify-center font-bold"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </form>

                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {measurements.slice(0, 5).map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800/80"
                    >
                      <span className="text-zinc-400">{m.date}</span>
                      <div className="flex items-center gap-4">
                        <span className="font-bold text-white">{m.weight} kg</span>
                        <span
                          className={`font-bold ${
                            m.waist > 86.0 ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        >
                          {m.waist} cm
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Asymetryczne Makro & Checklista */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                <h3 className="font-bold text-white text-base mb-3 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-emerald-400" />
                  Asymetryczne makro (Fitatu — Mezocykl 2)
                </h3>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                    <div className="text-xs text-zinc-400 mb-1">Poniedziałek – Czwartek</div>
                    <div className="text-lg font-bold text-white">2300 kcal</div>
                    <div className="text-[11px] text-zinc-400 mt-1">145B / 65T / 285W</div>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                    <div className="text-xs text-zinc-400 mb-1">Piątek – Niedziela (bufor)</div>
                    <div className="text-lg font-bold text-emerald-400">2500–2650 kcal</div>
                    <div className="text-[11px] text-zinc-400 mt-1">145B / 80-85T / 295-320W</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { key: 'steps', label: '7000 kroków' },
                    { key: 'creatine', label: '5 g kreatyny' },
                    { key: 'vitD', label: 'Witamina D3' },
                    { key: 'magnesium', label: 'Magnez na sen' },
                    { key: 'preWorkout', label: 'Posiłek ≤3g T' }
                  ].map((item) => (
                    <button
                      key={item.key}
                      onClick={() =>
                        setDailyChecks((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
                        dailyChecks[item.key]
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {dailyChecks[item.key] ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Checkpointy siłowe 21.03.2027 */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                <h3 className="font-bold text-white text-base mb-3">
                  Checkpointy siłowe (21.03.2027)
                </h3>
                <div className="space-y-2">
                  {STRENGTH_CHECKPOINTS.map((cp, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span>{cp.icon}</span>
                        <div>
                          <div className="font-semibold text-white">{cp.name}</div>
                          <div className="text-[11px] text-zinc-500">Baza: {cp.start}</div>
                        </div>
                      </div>
                      <div className="text-right font-bold text-emerald-400 text-xs sm:text-sm">
                        {cp.target}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Oś czasu Makrocyklu 2026-2027 */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                <h3 className="font-bold text-white text-base mb-3">
                  Makrocykl 2026–2027 (Cel: Tajlandia)
                </h3>
                <div className="space-y-3">
                  {MACROCYCLE_PHASES.map((phase) => (
                    <div
                      key={phase.id}
                      className={`p-3.5 rounded-xl border ${
                        phase.status === 'active'
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : 'bg-zinc-950 border-zinc-800/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-sm text-white">{phase.title}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            phase.status === 'active'
                              ? 'bg-emerald-500 text-zinc-950'
                              : phase.status === 'completed'
                              ? 'bg-zinc-800 text-zinc-400'
                              : 'bg-zinc-900 text-zinc-500 border border-zinc-800'
                          }`}
                        >
                          {phase.status === 'active'
                            ? 'Aktywna'
                            : phase.status === 'completed'
                            ? 'Zakończona'
                            : 'Wkrótce'}
                        </span>
                      </div>
                      <div className="text-xs text-emerald-400/90 font-medium mb-1">{phase.dates}</div>
                      <p className="text-xs text-zinc-300 leading-relaxed">{phase.desc}</p>
                      <p className="text-[11px] text-zinc-500 mt-1.5">{phase.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* --- WIDOK 4: HISTORIA --- */}
          {activeTab === 'historia' && (
            <div className="space-y-4">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">Historia treningów</h2>
                  <p className="text-xs text-zinc-400">
                    Zapisane sesje synchronizowane z chmurą
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-emerald-400">{workoutHistory.length}</div>
                  <div className="text-[11px] text-zinc-500">sesji</div>
                </div>
              </div>

              {workoutHistory.length === 0 ? (
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center text-zinc-400 text-sm">
                  Nie masz jeszcze zapisanych treningów. Ukończ pierwszy Plan A lub B w zakładce „Trening”.
                </div>
              ) : (
                <div className="space-y-3">
                  {workoutHistory.map((w) => (
                    <div key={w.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-bold text-xs border border-emerald-500/25">
                            Plan {w.plan}
                          </span>
                          <span className="text-sm font-semibold text-white">{w.date}</span>
                          {w.emergencyMode && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                              Awaryjny
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-zinc-400">{w.durationMin} min</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs text-zinc-300 mt-2">
                        <div className="bg-zinc-950 rounded-lg p-2 border border-zinc-800/80">
                          Serie wykonane: <span className="font-bold text-white">{w.totalSetsCompleted}</span>
                        </div>
                        <div className="bg-zinc-950 rounded-lg p-2 border border-zinc-800/80">
                          Objętość: <span className="font-bold text-emerald-400">{w.totalVolume} kg</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* PŁYWAJĄCY MINUTNIK PRZERW */}
      <div className="fixed bottom-20 md:bottom-6 right-4 z-40">
        {timerExpanded ? (
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl p-3.5 w-64">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                Przerwa
              </span>
              <button
                onClick={() => setTimerExpanded(false)}
                className="text-zinc-500 hover:text-zinc-200 p-1"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            <div className="text-3xl font-mono font-bold text-center text-white my-2">
              {formatTime(restTimeLeft)}
            </div>

            <div className="flex items-center justify-center gap-2 mb-3">
              <button
                onClick={() => setRestRunning((r) => !r)}
                className="flex-1 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1"
              >
                {restRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {restRunning ? 'Pauza' : 'Start'}
              </button>
              <button
                onClick={() => {
                  setRestRunning(false);
                  setRestTimeLeft(restDuration);
                }}
                className="p-2 rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[15, 45, 60, 75, 90, 120, 150].map((sec) => (
                <button
                  key={sec}
                  onClick={() => startRestTimer(sec)}
                  className={`py-1 rounded-lg text-[11px] font-bold transition-all ${
                    restDuration === sec
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button
            onClick={() => setTimerExpanded(true)}
            className={`flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl border font-bold text-sm transition-all ${
              restRunning
                ? 'bg-emerald-500 text-zinc-950 border-emerald-400 animate-pulse'
                : 'bg-zinc-900 text-white border-zinc-700'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{restRunning || restTimeLeft > 0 ? formatTime(restTimeLeft) : 'Timer'}</span>
            <ChevronUp className="w-3.5 h-3.5 opacity-70" />
          </button>
        )}
      </div>

      {/* DOLNA NAWIGACJA (MOBILE - iPhone 17) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-zinc-900/95 backdrop-blur-md border-t border-zinc-800 px-2 pb-5 pt-2 z-30">
        <div className="grid grid-cols-4 gap-1">
          {[
            { id: 'trening', label: 'Trening', icon: Dumbbell },
            { id: 'plan', label: 'Plan', icon: BookOpen },
            { id: 'cele', label: 'Cele', icon: Target },
            { id: 'historia', label: 'Historia', icon: History }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all ${
                  active ? 'text-emerald-400' : 'text-zinc-500'
                }`}
              >
                <Icon className={`w-5 h-5 mb-0.5 ${active ? 'stroke-[2.5]' : ''}`} />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
