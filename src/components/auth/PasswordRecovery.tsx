import { useState, type FormEvent } from 'react';
import { administration } from '../../services/administration';
import { supabase } from '../../services/supabaseClient';

const questions = [
  '¿Qué palabra elegiste como pista de recuperación?',
  '¿Qué frase elegiste como segunda pista de recuperación?'
];

const fieldClass = 'w-full rounded-xl border border-cyan-500/30 bg-slate-950 px-3 py-2 text-sm text-white';
const submitClass = 'rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50';

function Answers({ required, onChange }: { required: boolean; onChange: (index: number, value: string) => void }) {
  return <fieldset className="space-y-3">
    <legend className="mb-2 text-sm font-semibold">Preguntas de seguridad</legend>
    {questions.map((question, index) => <label key={question} className="block text-sm">
      {question}
      <input className={fieldClass} type="password" minLength={4} maxLength={120} required={required}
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
      <p className="text-sm text-slate-300">Elige dos respuestas distintas que puedas recordar. Se pedirán antes de enviar el enlace de recuperación.</p>
      <Answers required onChange={(index, value) => setAnswers(previous => previous.map((answer, i) => i === index ? value : answer))} />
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
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await administration('recover', { identifier, answers });
      setAnswers(['', '']);
      setSent(true);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="space-y-4 text-white" aria-labelledby="sd-recuperar">
    <h2 id="sd-recuperar" className="text-xl font-bold">Recuperar contraseña</h2>
    {sent
      ? <p role="status" className="text-sm">Si la cuenta puede recuperarse y los datos coinciden, recibirás un enlace en el correo asociado.</p>
      : <form className="space-y-4" onSubmit={submit}>
        <label className="block text-sm">Usuario o correo
          <input className={fieldClass} autoComplete="username" required maxLength={150} value={identifier}
            onChange={event => setIdentifier(event.target.value)} />
        </label>
        <p className="text-sm text-slate-300">Responde estas preguntas si ya las configuraste en Ajustes.</p>
        <Answers required={false} onChange={(index, value) => setAnswers(previous => previous.map((answer, i) => i === index ? value : answer))} />
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <button type="submit" className={submitClass} disabled={busy}>Solicitar enlace de recuperación</button>
      </form>}
    <button type="button" className="text-sm text-cyan-300" onClick={onClose}>Volver al ingreso</button>
  </section>;
}

export function ResetPassword({ onClose }: { onClose: () => void }) {
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (next !== confirm || next.length < 10 || next.length > 72) {
      setError('Escribe dos contraseñas iguales de 10 a 72 caracteres.');
      return;
    }
    setBusy(true);
    try {
      const result = await supabase.auth.updateUser({ password: next });
      if (result.error) throw result.error;
      setNext('');
      setConfirm('');
      setSaved(true);
    } catch {
      setError('No se pudo guardar la contraseña. Solicita un enlace nuevo si el anterior venció.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="grid min-h-screen place-items-center bg-slate-950 p-4 text-white">
    <section className="w-full max-w-md space-y-4 rounded-2xl border border-cyan-600/40 bg-slate-900 p-6">
      <h1 className="text-xl font-bold">Restablecer contraseña</h1>
      {saved ? <p role="status">Contraseña actualizada. Vuelve a iniciar sesión con la nueva clave.</p> :
        <form className="space-y-4" onSubmit={submit}>
          <label className="block text-sm">Nueva contraseña
            <input className={fieldClass} type="password" autoComplete="new-password" minLength={10} maxLength={72} required
              value={next} onChange={event => setNext(event.target.value)} />
          </label>
          <label className="block text-sm">Confirmar contraseña
            <input className={fieldClass} type="password" autoComplete="new-password" minLength={10} maxLength={72} required
              value={confirm} onChange={event => setConfirm(event.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <button className={submitClass} disabled={busy} type="submit">Restablecer contraseña</button>
        </form>}
      <button className="text-sm text-cyan-300" type="button" onClick={onClose}>Volver al ingreso</button>
    </section>
  </main>;
}
