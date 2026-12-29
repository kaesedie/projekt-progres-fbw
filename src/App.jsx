import React, { useEffect, useMemo, useState } from 'react';
import {
  Dumbbell,
  TrendingUp,
  Scale,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';

const STORAGE_KEY = 'projekt_progres_fbw_v1';

const DEFAULT_PLANS = {
  A: [
    { id: 'a1', name: 'Przysiad ze sztangą', sets: 3, minReps: 6, maxReps: 8, targetWeight: 80 },
    { id: 'a2', name: 'Wyciskanie leżąc', sets: 3, minReps: 6, maxReps: 10, targetWeight: 70 },
    { id: 'a3', name: 'Wiosłowanie sztangą', sets: 3, minReps: 8, maxReps: 10, targetWeight: 65 },
  ],
  B: [
    { id: 'b1', name: 'Rumuński martwy ciąg', sets: 3, minReps: 8, maxReps: 10, targetWeight: 90 },
    { id: 'b2', name: 'OHP (wyciskanie żołnierskie)', sets: 3, minReps: 6, maxReps: 10, targetWeight: 45 },
    { id: 'b3', name: 'Ściąganie drążka / podciąganie', sets: 3, minReps: 8, maxReps: 12, targetWeight: 0 },
  ],
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { sessions: [], measurements: [] };
    const parsed = JSON.parse(raw);
    return {
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      measurements: Array.isArray(parsed.measurements) ? parsed.measurements : [],
    };
  } catch {
    return { sessions: [], measurements: [] };
  }
}

export default function App() {
  const [tab, setTab] = useState('workout');
  const [planKey, setPlanKey] = useState('A');
  const [data, setData] = useState(loadInitialState);

  const [draftReps, setDraftReps] = useState({});
  const [draftWeight, setDraftWeight] = useState({});
  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [goalMode, setGoalMode] = useState('recomp');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignoruj błędy limitu pamięci przeglądarki
    }
  }, [data]);

  const exercises = DEFAULT_PLANS[planKey];

  const lastSessionByExercise = useMemo(() => {
    const map = {};
    for (const session of data.sessions) {
      for (const item of session.entries || []) {
        if (!map[item.id]) map[item.id] = item;
      }
    }
    return map;
  }, [data.sessions]);

  function getSuggestion(ex) {
    const prev = lastSessionByExercise[ex.id];
    if (!prev) return { weight: ex.targetWeight, note: 'Start bazowy' };
    if (prev.reps >= ex.maxReps) {
      return {
        weight: Number((prev.weight + 2.5).toFixed(1)),
        note: `Double progression: było ${prev.reps} powt. -> +2.5 kg`,
      };
    }
    return { weight: prev.weight, note: `Zbieraj powtórzenia do ${ex.maxReps}` };
  }

  function isPlateau(exId) {
    const history = data.sessions
      .flatMap((s) => s.entries || [])
      .filter((e) => e.id === exId)
      .slice(0, 3);
    if (history.length < 3) return false;
    return history.every((h) => h.weight === history[0].weight && h.reps <= history[0].reps);
  }

  function saveWorkout(e) {
    e.preventDefault();
    const entries = exercises.map((ex) => {
      const suggestion = getSuggestion(ex);
      const weight = Number(draftWeight[ex.id] ?? suggestion.weight);
      const reps = Number(draftReps[ex.id] ?? ex.minReps);
      return { id: ex.id, name: ex.name, weight, reps };
    });

    const newSession = {
      id: String(Date.now()),
      date: new Date().toISOString().slice(0, 10),
      plan: planKey,
      entries,
    };

    setData((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
    }));
    setDraftReps({});
    setDraftWeight({});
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
    setData((prev) => ({
      ...prev,
      measurements: [entry, ...prev.measurements],
    }));
    setWeightKg('');
    setWaistCm('');
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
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
        setData({
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
          measurements: Array.isArray(parsed.measurements) ? parsed.measurements : [],
        });
      } catch {
        alert('Nieprawidłowy plik JSON.');
      }
    };
    reader.readAsText(file);
  }

  function resetAll() {
    if (!window.confirm('Wyczyścić wszystkie lokalne treningi i pomiary?')) return;
    setData({ sessions: [], measurements: [] });
  }

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: 20, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>Projekt Progres — FBW Tracker</h1>
          <p style={{ margin: '4px 0 0', opacity: 0.75, fontSize: 14 }}>
            Tryb lokalny (localStorage) • Gotowe pod iPhone i desktop
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={exportJson} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', cursor: 'pointer' }}>
            <Download size={16} /> Eksport
          </button>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', border: '1px solid #ccc', cursor: 'pointer' }}>
            <Upload size={16} /> Import
            <input type="file" accept="application/json" onChange={importJson} hidden />
          </label>
          <button type="button" onClick={resetAll} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', cursor: 'pointer' }}>
            <RotateCcw size={16} /> Reset
          </button>
        </div>
      </header>

      <nav style={{ display: 'flex', gap: 8, marginTop: 18, marginBottom: 18 }}>
        <button type="button" onClick={() => setTab('workout')} style={{ padding: '8px 14px', fontWeight: tab === 'workout' ? 700 : 400, cursor: 'pointer' }}>
          <Dumbbell size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} /> Trening FBW
        </button>
        <button type="button" onClick={() => setTab('body')} style={{ padding: '8px 14px', fontWeight: tab === 'body' ? 700 : 400, cursor: 'pointer' }}>
          <Scale size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} /> Sylwetka
        </button>
        <button type="button" onClick={() => setTab('history')} style={{ padding: '8px 14px', fontWeight: tab === 'history' ? 700 : 400, cursor: 'pointer' }}>
          <TrendingUp size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} /> Historia ({data.sessions.length})
        </button>
      </nav>

      {tab === 'workout' && (
        <form onSubmit={saveWorkout}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            {['A', 'B'].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setPlanKey(key)}
                style={{ padding: '8px 16px', fontWeight: planKey === key ? 700 : 400, cursor: 'pointer' }}
              >
                Plan {key}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {exercises.map((ex) => {
              const suggestion = getSuggestion(ex);
              const plateau = isPlateau(ex.id);
              return (
                <div key={ex.id} style={{ border: '1px solid #d4d4d8', borderRadius: 10, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong>{ex.name}</strong>
                    <span style={{ fontSize: 13, opacity: 0.8 }}>
                      {ex.sets} serie • {ex.minReps}-{ex.maxReps} powt.
                    </span>
                  </div>
                  <div style={{ fontSize: 13, marginTop: 6, opacity: 0.85 }}>{suggestion.note}</div>
                  {plateau && (
                    <div style={{ marginTop: 6, fontSize: 13, color: '#b45309', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <AlertTriangle size={15} /> Sygnał stagnacji (3 ostatnie sesje bez progresu)
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                    <label style={{ fontSize: 13 }}>
                      Ciężar (kg):{' '}
                      <input
                        type="number"
                        step="0.5"
                        defaultValue={suggestion.weight}
                        value={draftWeight[ex.id] ?? ''}
                        placeholder={String(suggestion.weight)}
                        onChange={(e) => setDraftWeight((p) => ({ ...p, [ex.id]: e.target.value }))}
                        style={{ width: 84, padding: 6 }}
                      />
                    </label>
                    <label style={{ fontSize: 13 }}>
                      Powtórzenia:{' '}
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={draftReps[ex.id] ?? ''}
                        placeholder={String(ex.minReps)}
                        onChange={(e) => setDraftReps((p) => ({ ...p, [ex.id]: e.target.value }))}
                        style={{ width: 72, padding: 6 }}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          <button type="submit" style={{ marginTop: 16, padding: '10px 18px', fontWeight: 700, cursor: 'pointer' }}>
            <CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} /> Zapisz trening Plan {planKey}
          </button>
        </form>
      )}

      {tab === 'body' && (
        <div>
          <form onSubmit={saveMeasurement} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
            <input
              type="number"
              step="0.1"
              placeholder="Waga (kg)"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              style={{ padding: 8, width: 130 }}
            />
            <input
              type="number"
              step="0.5"
              placeholder="Talia (cm)"
              value={waistCm}
              onChange={(e) => setWaistCm(e.target.value)}
              style={{ padding: 8, width: 130 }}
            />
            <select value={goalMode} onChange={(e) => setGoalMode(e.target.value)} style={{ padding: 8 }}>
              <option value="recomp">Rekompozycja</option>
              <option value="bulk">Masa</option>
              <option value="cut">Redukcja</option>
            </select>
            <button type="submit" style={{ padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>
              Dodaj pomiar
            </button>
          </form>

          {data.measurements.length === 0 ? (
            <p style={{ opacity: 0.7 }}>Brak zapisanych pomiarów.</p>
          ) : (
            <ul style={{ paddingLeft: 18 }}>
              {data.measurements.map((m) => (
                <li key={m.id} style={{ marginBottom: 6 }}>
                  {m.date} — waga: <strong>{m.weight ?? '-'} kg</strong>, talia: <strong>{m.waist ?? '-'} cm</strong> ({m.goalMode})
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div>
          {data.sessions.length === 0 ? (
            <p style={{ opacity: 0.7 }}>Brak zapisanych treningów.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {data.sessions.map((s) => (
                <div key={s.id} style={{ border: '1px solid #d4d4d8', borderRadius: 10, padding: 12 }}>
                  <strong>{s.date} — Plan {s.plan}</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                    {(s.entries || []).map((entry) => (
                      <li key={entry.id}>
                        {entry.name}: {entry.weight} kg × {entry.reps} powt.
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
