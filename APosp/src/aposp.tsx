import React, { useState, useEffect, useMemo } from 'react'
import type { StateMachine } from './types/StateMachine'
import { ParseTextSchema } from './datas/ParseText'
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
  const [sessionId, setSessionId] = useState<string>('')
  const [customEvent, setCustomEvent] = useState<string>('')

  useEffect(() => {
  strangler.getSchema().then((data) => setSchema(data))
  strangler.startSession().then((id) => setSessionId(id))
}, [])

const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const parsed = ParseTextSchema(ev.target?.result as string)
      setSchema(parsed)
      setStatus(`Текстовая схема из файла ${file.name} загружена`)
    } catch {
      setStatus('Ошибка: некорректный текстовый файл схемы');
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

const handleSendEvent = async (eventName: string) => {
  if (!eventName.trim()) return
  try {
    await strangler.sendEvent(sessionId, eventName)
    const nextState = iterator?.next(eventName)
    if (!nextState) {
      setStatus(`Ошибка: событие "${eventName}" недопустимо в текущем состоянии!`)
      return
    }
    setStatus(`Переход выполнен: состояние ${nextState.id}`)
    setCustomEvent('')
    rerender()
  } catch (err: any) {
    setStatus(err.message || 'Ошибка выполнения события')
  }
}

  return (
    <div>
      <h1>
        Версия схемы: {schema?.version}
      </h1>
      <p>Активный процесс (Session ID): <strong>{sessionId}</strong></p>
           {schema?.states.map((st) => {
        const isCurrent = current?.id === st.id;
        const isAvailable = availableIds.includes(st.id);
        const nodeEvents = schema.transitions.filter((t) => t.from === st.id);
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
            <div>
  Поддерживаемые события: {nodeEvents.map((e) => `${e.event} -> ${e.to}`).join(', ') || 'нет'}
</div>
            {st.id} — {st.name} Outgoing: ({st.outGo.id}: {st.outGo.message})
          </div>
        );
      })}

      {transitions.map((tr) => (
        <button key={tr.event} onClick={() => handleSendEvent(tr.event)}>
          {tr.event} {'->'} {tr.to}
        </button>
      ))}

      <div style={{ margin: '10px 0' }}>
  <input
    type="text"
    value={customEvent}
    onChange={(e) => setCustomEvent(e.target.value)}
    placeholder="Введите событие вручную..."
  />
  <button onClick={() => handleSendEvent(customEvent)}>Отправить событие</button>
  <button onClick={() => strangler.startSession().then((id) => { setSessionId(id); iterator?.reset(); rerender(); })}>
    Новый процесс
  </button>
</div>

      {status && <p>{status}</p>}
      <button onClick={() => { iterator?.reset(); rerender(); }}>Сброс</button>
      <button onClick={handleClone}>Клонировать текущее (Прототип)</button>
      <input type="file" accept=".txt" onChange={handleFileUpload} />
<button onClick={handlePublish}>Опубликовать на Backend</button>
<label>
  <input
    type="checkbox"
    onChange={(e) => {
  strangler.setUseRealApi(e.target.checked);
  strangler.getSchema().then((data) => setSchema(data));
  strangler.startSession().then((id) => setSessionId(id));
}}
  />
  Real Backend API (Душитель)
</label>

    </div>
  )
}