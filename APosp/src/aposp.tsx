import React, { useState, useEffect, useMemo } from 'react'
import type { StateMachine } from './types/StateMachine'
import { Iterator } from './patterns/Iterator'
import { ProtoType } from './patterns/ProtoType'
import { Strangler } from './patterns/Strangler'

export default function APosp() {
  const [schema, setSchema] = useState<StateMachine | null>(null)
  const [status, setStatus] = useState<string>('')
  const [, setTick] = useState<number>(0)
  const rerender = () => setTick((t) => t + 1)
  const strangler = useMemo(() => new Strangler(), [])
  const iterator = useMemo(() => (schema ? new Iterator(schema) : null), [schema])
  const current = iterator?.current()
  const transitions = iterator?.getAvailableTransitions() || []
  const availableIds = transitions.map((t) => t.to)

  useEffect(() => { strangler.getSchema().then((data) => setSchema(data)) }, [])

const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const parsed = JSON.parse(ev.target?.result as string);
      setSchema(parsed);
      setStatus(`Файл ${file.name} успешно загружен`);
    } catch {
      setStatus('Ошибка: некорректный JSON-файл');
    }
  };
  reader.readAsText(file);
};

const handlePublish = async () => {
  if (!schema) return;
  try {
    const msg = await strangler.publishSchema(schema);
    setStatus(msg);
    const updated = await strangler.getSchema();
setSchema(updated);

  } catch (err: any) {
    setStatus(err.message || 'Ошибка публикации');
  }
};

  const handleClone = () => {
  if (!schema || !current) return;
  const cloned = new ProtoType(current).clone()
  setSchema({
    ...schema,
    states: [...schema.states, cloned],
    transitions: [
      ...schema.transitions,
      { from: current.id, to: cloned.id, event: `TO_${cloned.name.toUpperCase()}` },
    ],
  });
  setStatus(`Склонировано состояние: ${cloned.id}`);
};

  return (
    <div>
      <h1>
        Версия схемы: {schema?.version}
      </h1>
           {schema?.states.map((st) => {
        const isCurrent = current?.id === st.id;
        const isAvailable = availableIds.includes(st.id);
        return (
          <div
            key={st.id}
            style={{
  background: isCurrent ? '#dcfce7' : isAvailable ? '#dbeafe' : '#ffffff',
  color: '#0f172a',
  padding: '8px 12px',
  margin: '6px 0',
  borderRadius: '6px',
}}

          >
            {st.id} — {st.name} Outgoing: ({st.outGo.id}: {st.outGo.message})
          </div>
        );
      })}

      {transitions.map((tr) => (
        <button  key={tr.event} onClick={() => { iterator?.next(tr.event); rerender(); }}>
          {tr.event} {'->'} {tr.to}
        </button>
      ))}

      {status && <p>{status}</p>}
      <button onClick={() => { iterator?.reset(); rerender(); }}>Сброс</button>
      <button onClick={handleClone}>Клонировать текущее (Прототип)</button>
      <input type="file" accept=".json" onChange={handleFileUpload} />
<button onClick={handlePublish}>Опубликовать на Backend</button>
<label>
  <input
    type="checkbox"
    onChange={(e) => {
  strangler.setUseRealApi(e.target.checked);
  strangler.getSchema().then((data) => setSchema(data));
}}

  />
  Real Backend API (Душитель)
</label>

    </div>
  )
}