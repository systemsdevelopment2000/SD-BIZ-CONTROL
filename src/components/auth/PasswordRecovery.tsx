import { useState, type FormEvent } from 'react';
import { administration } from '../../services/administration';

const questions = [
  '¿Qué palabra elegiste como pista de recuperación?',
  '¿Qué frase elegiste como segunda pista de recuperación?'
];

const fieldClass = 'w-full rounded-xl border border-cyan-500/30 bg-slate-950 px-3 py-2 text-sm text-white';
const submitClass = 'rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50';

function Answers({ onChange }: { onChange: (index: number, value: string) => void }) {
  return <fieldset className="space-y-3">
    <legend className="mb-2 text-sm font-semibold">Preguntas de seguridad</legend>
    {questions.map((question, index) => <label key={question} className="block text-sm">
      {question}
      <input className={fieldClass} type="password" minLength={16} maxLength={120} required
        autoComplete="off" onChange={event => onChange(index, event.target.value)} />
    </label>)}
  </fieldset>;
}

export function SecurityQuestions({ onClose }: { onClose: () => void }) {
  const [answers, setAnswers] = useState(['', '']);
  const [current, setCurrent] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await administration('saveSecurityQuestions', { answers, current });
      setSaved(true);
      setAnswers(['', '']);
      setCurrent('');
      setMessage('Preguntas de seguridad guardadas.');
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="space-y-3 rounded-2xl border border-cyan-700/40 bg-slate-900 p-4 text-white">
    {saved ? <p role="status">{message}</p> : <form className="space-y-3" onSubmit={submit}>
      <p className="text-sm text-slate-300">Elige dos frases de al menos 16 caracteres con palabras que solo tú conozcas. Evita nombres y fechas que otras personas puedan adivinar.</p>
      <Answers onChange={(index, value) => setAnswers(previous => previous.map((answer, i) => i === index ? value : answer))} />
      <label className="block text-sm">Contraseña actual
        <input className={fieldClass} type="password" required maxLength={256} autoComplete="current-password"
          value={current} onChange={event => setCurrent(event.target.value)} />
      </label>
      {message && <p role="alert" className="text-sm text-rose-300">{message}</p>}
      <button type="submit" className={submitClass} disabled={busy}>Guardar preguntas</button>
    </form>}
    <button type="button" className="text-sm text-cyan-300" onClick={onClose}>{saved ? 'Cerrar' : 'Cancelar'}</button>
  </section>;
}

export function RequestRecovery({ initialUser, onClose }: { initialUser: string; onClose: () => void }) {
  const [identifier, setIdentifier] = useState(initialUser);
  const [answers, setAnswers] = useState(['', '']);
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (next !== confirm) {
      setError('Las contraseñas deben coincidir.');
      return;
    }
    setBusy(true);
    try {
      await administration('recover', { identifier, answers, next });
      setAnswers(['', '']);
      setNext('');
      setConfirm('');
      setSaved(true);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="space-y-4 text-white" aria-labelledby="sd-recuperar">
    <h2 id="sd-recuperar" className="text-xl font-bold">Recuperar contraseña</h2>
    {saved
      ? <p role="status" className="text-sm">Contraseña actualizada. Entra con tu usuario y la nueva clave.</p>
      : <form className="space-y-4" onSubmit={submit}>
        <label className="block text-sm">Usuario
          <input className={fieldClass} autoComplete="username" required maxLength={40} value={identifier}
            onChange={event => setIdentifier(event.target.value)} />
        </label>
        <p className="text-sm text-slate-300">Usa las respuestas que guardaste en Ajustes. Si aún no las configuraste, solicita un restablecimiento al administrador.</p>
        <Answers onChange={(index, value) => setAnswers(previous => previous.map((answer, i) => i === index ? value : answer))} />
        <label className="block text-sm">Nueva contraseña
          <input className={fieldClass} type="password" autoComplete="new-password" minLength={10} maxLength={72} required
            value={next} onChange={event => setNext(event.target.value)} />
        </label>
        <label className="block text-sm">Confirmar contraseña
          <input className={fieldClass} type="password" autoComplete="new-password" minLength={10} maxLength={72} required
            value={confirm} onChange={event => setConfirm(event.target.value)} />
        </label>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <button type="submit" className={submitClass} disabled={busy}>Restablecer contraseña</button>
      </form>}
    <button type="button" className="text-sm text-cyan-300" onClick={onClose}>Volver al ingreso</button>
  </section>;
}
