import { useState, useMemo, useEffect } from 'react';
import type { StateMachineSchema, ProcessResult } from './types/stateMachine';
import { StateMachineIterator } from './patterns/Iterator';
import { StateNodePrototype, SchemaPrototype } from './patterns/ProtoType';
import { StranglerStateProcessor } from './patterns/Strangler';

const INITIAL_SCHEMA: StateMachineSchema = {
  initialStateId: '1',
  states: [
    {
      id: '1',
      name: 'login',
      outgoing: { id: 'out_1', message: 'Пользователь вошел в систему' },
    },
    {
      id: '2',
      name: 'dashboard',
      outgoing: { id: 'out_2', message: 'Загружена рабочая панель' },
    },
    {
      id: '3',
      name: 'logout',
      outgoing: { id: 'out_3', message: 'Выход из аккаунта выполнен' },
    },
  ],
  transitions: [
    { from: '1', to: '2', event: 'AUTH_SUCCESS' },
    { from: '2', to: '3', event: 'EXIT_CLICK' },
    { from: '3', to: '1', event: 'LOGIN_AGAIN' },
  ],
};

function APosp() {
  const [schema, setSchema] = useState<StateMachineSchema>(INITIAL_SCHEMA);
  const [jsonText, setJsonText] = useState(() =>
    JSON.stringify(INITIAL_SCHEMA, null, 2)
  );
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<ProcessResult[]>([]);
  const [, setRenderTick] = useState(0);

  const rerender = () => setRenderTick((n) => n + 1);

  const iterator = useMemo(() => new StateMachineIterator(schema), [schema]);
  const strangler = useMemo(() => new StranglerStateProcessor(['1']), []);

  const currentState = iterator.current();

  useEffect(() => {
    if (currentState) {
      strangler.process(currentState).then((res) => setLogs([res]));
    }
  }, [schema, iterator, strangler]);

  const handleNext = async (event?: string) => {
    const next = iterator.next(event);
    if (next) {
      const res = await strangler.process(next);
      setLogs((prev) => [res, ...prev]);
      rerender();
    }
  };

  const handleReset = async () => {
    iterator.reset();
    const initial = iterator.current();
    if (initial) {
      const res = await strangler.process(initial);
      setLogs([res]);
      rerender();
    }
  };

  const handleClone = () => {
    if (!currentState) return;
    const clonedNode = new StateNodePrototype(currentState).clone();
    const nextSchema = new SchemaPrototype(schema).clone();

    nextSchema.states.push(clonedNode);
    nextSchema.transitions.push({
      from: currentState.id,
      to: clonedNode.id,
      event: `TO_${clonedNode.name.toUpperCase()}`,
    });

    setSchema(nextSchema);
    setJsonText(JSON.stringify(nextSchema, null, 2));
  };

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed.states || !parsed.transitions || !parsed.initialStateId) {
        throw new Error('В JSON должны быть initialStateId, states и transitions');
      }
      setSchema(parsed);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Ошибка синтаксиса JSON');
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'system-ui, sans-serif', color: '#1e293b' }}>
      {/* ЛЕВАЯ ПАНЕЛЬ */}
      <div style={{ width: '360px', padding: '16px', background: '#f8fafc', borderRight: '1px solid #cbd5e1', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h2 style={{ margin: 0, fontSize: '18px' }}>State Machine Dashboard</h2>

        {/* Паттерн Прототип */}
        <div style={{ padding: '12px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
          <strong>1. Паттерн «Прототип»</strong>
          <p style={{ fontSize: '12px', color: '#64748b', margin: '6px 0 10px' }}>
            Глубокое копирование активного состояния и схемы:
          </p>
          <button
            onClick={handleClone}
            disabled={!currentState}
            style={{ width: '100%', padding: '8px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
          >
            Клонировать «{currentState?.id} - {currentState?.name}»
          </button>
        </div>

        {/* Паттерн Душитель */}
        <div style={{ padding: '12px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
          <strong>2. Паттерн «Душитель»</strong>
          <p style={{ fontSize: '12px', color: '#64748b', margin: '6px 0 8px' }}>
            Галочка = перевод состояния на новый процессор (Modern):
          </p>
          {schema.states.map((st) => (
            <label key={st.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', marginBottom: '4px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={strangler.isMigrated(st.id)}
                onChange={() => {
                  strangler.toggleMigration(st.id);
                  rerender();
                }}
              />
              <span>{st.id} — {st.name}</span>
            </label>
          ))}
        </div>

        {/* Редактор JSON */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <strong style={{ marginBottom: '6px' }}>JSON-схема:</strong>
          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            style={{ flex: 1, minHeight: '180px', fontFamily: 'monospace', fontSize: '12px', padding: '8px', borderRadius: '6px', border: '1px solid #94a3b8' }}
          />
          {error && <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>{error}</div>}
          <button
            onClick={handleApplyJson}
            style={{ marginTop: '8px', padding: '8px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
          >
            Применить JSON
          </button>
        </div>
      </div>

      {/* ПРАВАЯ ПАНЕЛЬ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Панель управления Итератором */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #cbd5e1', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', background: '#fff' }}>
          <button
            onClick={() => handleNext()}
            disabled={!iterator.hasNext()}
            style={{ padding: '8px 14px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            ▶ Следующий шаг (Iterator.next)
          </button>

          {iterator.getAvailableTransitions().map((tr, idx) => (
            <button
              key={idx}
              onClick={() => handleNext(tr.event)}
              style={{ padding: '7px 12px', background: '#e2e8f0', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}
            >
              Событие: {tr.event} → [{tr.to}]
            </button>
          ))}

          <button
            onClick={handleReset}
            style={{ marginLeft: 'auto', padding: '8px 12px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
          >
            ↺ Сброс
          </button>
        </div>

        {/* Визуальная схема состояний на чистом CSS */}
        <div style={{ flex: 1, padding: '24px', background: '#f1f5f9', overflowY: 'auto' }}>
          <div style={{ fontSize: '13px', color: '#475569', marginBottom: '12px' }}>
            <strong>3. Паттерн «Итератор» и карта состояний:</strong>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'stretch' }}>
            {schema.states.map((st) => {
              const isActive = currentState?.id === st.id;
              const isMigrated = strangler.isMigrated(st.id);
              const outgoingTransitions = schema.transitions.filter((t) => t.from === st.id);

              return (
                <div
                  key={st.id}
                  style={{
                    width: '240px',
                    padding: '14px',
                    borderRadius: '10px',
                    background: isActive ? '#dcfce7' : '#ffffff',
                    border: isActive ? '2px solid #16a34a' : '1px solid #cbd5e1',
                    boxShadow: isActive ? '0 4px 12px rgba(22, 163, 74, 0.2)' : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '15px' }}>{st.id} — {st.name}</strong>
                      {isActive && (
                        <span style={{ fontSize: '10px', background: '#16a34a', color: '#fff', padding: '2px 6px', borderRadius: '4px' }}>
                          АКТИВНО
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '12px', background: '#f8fafc', padding: '6px', borderRadius: '4px', border: '1px solid #e2e8f0', marginBottom: '8px' }}>
                      <div><strong>Outgoing ID:</strong> {st.outgoing.id}</div>
                      <div><strong>Message:</strong> {st.outgoing.message}</div>
                    </div>

                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                      <strong>Переходы:</strong>
                      {outgoingTransitions.length === 0 ? (
                        <div>Нет исходящих переходов</div>
                      ) : (
                        outgoingTransitions.map((t, i) => (
                          <div key={i}>• {t.event} → в узел <strong>{t.to}</strong></div>
                        ))
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: '12px',
                      paddingTop: '6px',
                      borderTop: '1px dashed #cbd5e1',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      color: isMigrated ? '#15803d' : '#b45309',
                    }}
                  >
                    Движок: {isMigrated ? 'Modern Engine (New)' : 'Legacy Engine (Old)'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Консоль исходящих сообщений */}
        <div style={{ height: '200px', background: '#0f172a', color: '#f8fafc', padding: '14px 20px', overflowY: 'auto', fontFamily: 'monospace', fontSize: '13px' }}>
          <div style={{ color: '#94a3b8', marginBottom: '8px' }}>
            Лог процессора (Исходящие в формате: id, сообщение):
          </div>
          {logs.map((item, idx) => (
            <div key={idx} style={{ padding: '5px 0', borderBottom: '1px solid #1e293b' }}>
              <span style={{ color: item.processedBy === 'MODERN_ENGINE' ? '#4ade80' : '#facc15', fontWeight: 'bold' }}>
                [{item.processedBy}]
              </span>{' '}
              <span style={{ color: '#38bdf8' }}>State #{item.state.id} ({item.state.name})</span> →{' '}
              <span>(id: "{item.outgoing.id}", message: "{item.outgoing.message}")</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default APosp;