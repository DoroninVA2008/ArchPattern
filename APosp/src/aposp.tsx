import React, { useState, useMemo, useEffect } from 'react'
import type { StateMachineSchema } from './types/StateMachine'
import { StateMachineIterator } from './patterns/Iterator'
import { StateNodePrototype, SchemaPrototype } from './patterns/ProtoType'
import { ApiStranglerService } from './patterns/ApiStrangler'

function APosp() {
  // Схема, с которой сейчас работает визуализатор и итератор
  const [schema, setSchema] = useState<StateMachineSchema | null>(null);
  // Текущая опубликованная версия на сервере
  const [publishedVersion, setPublishedVersion] = useState<string>('—');
  // Текст JSON в редакторе (черновик для отправки)
  const [draftJson, setDraftJson] = useState<string>('');

  // Уведомления о загрузке / публикации / ошибках
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [, setTick] = useState(0);
  const rerender = () => setTick((t) => t + 1);

  // 1. Паттерн ДУШИТЕЛЬ (управляет источником данных: Mock или Real API)
  const apiStrangler = useMemo(() => new ApiStranglerService(), []);

  // Загрузка актуальной опубликованной схемы при открытии админки
  const loadPublishedSchema = async () => {
    setIsLoading(true);
    setStatusBanner(null);
    try {
      const { schema: loaded, source } = await apiStrangler.fetchCurrentSchema();
      setSchema(loaded);
      setPublishedVersion(loaded.version || '1.0');
      setDraftJson(JSON.stringify(loaded, null, 2));
      setStatusBanner({
        type: 'success',
        text: `Загружена актуальная схема v${loaded.version || '1.0'} (Источник: ${source})`,
      });
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        text: err.message || 'Не удалось получить схему от Backend',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPublishedSchema();
  }, []);

  // 2. Паттерн ИТЕРАТОР (для пошагового прохода и подсветки на графе)
  const iterator = useMemo(() => {
    if (!schema) return null;
    return new StateMachineIterator(schema);
  }, [schema]);

  const currentState = iterator?.current() || null;
  const availableTransitions = iterator?.getAvailableTransitions() || [];
  const availableTargetIds = new Set(availableTransitions.map((t) => t.to));

  // Загрузка .json файла с компьютера администратора
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setDraftJson(content);
      try {
        const parsed = JSON.parse(content);
        setSchema(parsed); // Сразу обновляем предпросмотр графа
        setStatusBanner({
          type: 'success',
          text: `Файл "${file.name}" загружен в предпросмотр. Нажмите «Опубликовать на Backend» для сохранения.`,
        });
      } catch {
        setStatusBanner({
          type: 'error',
          text: `Файл "${file.name}" содержит синтаксическую ошибку JSON.`,
        });
      }
    };
    reader.readAsText(file);
  };

  // Отправка схемы на Backend через паттерн Душитель
  const handlePublishToBackend = async () => {
    setIsLoading(true);
    setStatusBanner(null);
    try {
      const response = await apiStrangler.publishSchema(draftJson);
      if (response.schema) {
        setSchema(response.schema);
        setDraftJson(JSON.stringify(response.schema, null, 2));
      }
      setPublishedVersion(response.version);
      setStatusBanner({
        type: 'success',
        text: `${response.message} [${response.source}]`,
      });
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        text: err.message || 'Ошибка при отправке схемы на Backend',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Паттерн ПРОТОТИП (клонирование активного узла в черновик новой версии)
  const handleCloneNode = () => {
    if (!schema || !currentState) return;
    const clonedNode = new StateNodePrototype(currentState).clone();
    const clonedSchema = new SchemaPrototype(schema).clone();

    clonedSchema.states.push(clonedNode);
    clonedSchema.transitions.push({
      from: currentState.id,
      to: clonedNode.id,
      event: `TO_${clonedNode.name.toUpperCase()}`,
    });

    setSchema(clonedSchema);
    setDraftJson(JSON.stringify(clonedSchema, null, 2));
    setStatusBanner({
      type: 'success',
      text: `Паттерн Прототип: создана копия состояния "${clonedNode.id} - ${clonedNode.name}". Не забудьте опубликовать!`,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', fontFamily: 'system-ui, sans-serif', color: '#0f172a' }}>
      {/* ВЕРХНЯЯ ШАПКА АДМИНКИ */}
      <header style={{ padding: '14px 24px', background: '#0f172a', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '18px' }}>State Machine — Панель Администратора (FE №2)</h1>
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>
            Паттерны: Prototype • Iterator • Strangler Fig
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Переключатель паттерна Душитель */}
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', background: '#1e293b', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={apiStrangler.isUsingRealBackend()}
              onChange={(e) => {
                apiStrangler.setUseRealBackend(e.target.checked);
                rerender();
              }}
            />
            <span>Душитель: Использовать Real Backend API</span>
          </label>

          {/* Текущая опубликованная версия */}
          <div style={{ background: '#16a34a', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold' }}>
            Опубликованная версия: v{publishedVersion}
          </div>
        </div>
      </header>

      {/* БАННЕР РЕЗУЛЬТАТОВ ЗАГРУЗКИ И ОШИБОК */}
      {statusBanner && (
        <div
          style={{
            padding: '10px 24px',
            background: statusBanner.type === 'success' ? '#dcfce7' : '#fee2e2',
            color: statusBanner.type === 'success' ? '#166534' : '#991b1b',
            borderBottom: `1px solid ${statusBanner.type === 'success' ? '#86efac' : '#fca5a5'}`,
            fontSize: '14px',
            fontWeight: 500,
          }}
        >
          {statusBanner.type === 'success' ? '✔ ' : '✖ '}
          {statusBanner.text}
        </div>
      )}

      {/* ОСНОВНАЯ РАБОЧАЯ ОБЛАСТЬ */}
      <div style={{ display: 'flex', flex: 1 }}>
        {/* ЛЕВАЯ КОЛОНКА: Загрузка файла, Прототип и Отправка на Backend */}
        <div style={{ width: '380px', padding: '16px', background: '#f8fafc', borderRight: '1px solid #cbd5e1', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Загрузка JSON-файла */}
          <div style={{ padding: '12px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
            <strong style={{ display: 'block', marginBottom: '8px', fontSize: '14px' }}>
              1. Загрузка JSON-файла схемы
            </strong>
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              style={{ fontSize: '13px', width: '100%' }}
            />
          </div>

          {/* Паттерн Прототип */}
          <div style={{ padding: '12px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
            <strong style={{ display: 'block', marginBottom: '6px', fontSize: '14px' }}>
              2. Паттерн «Прототип» (Клонирование)
            </strong>
            <button
              onClick={handleCloneNode}
              disabled={!currentState}
              style={{ width: '100%', padding: '8px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' }}
            >
              Клонировать узел «{currentState?.id} - {currentState?.name}»
            </button>
          </div>

          {/* Редактор JSON и отправка на Backend */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <strong style={{ fontSize: '14px' }}>3. JSON-схема (черновик):</strong>
              <button
                onClick={loadPublishedSchema}
                style={{ fontSize: '11px', padding: '3px 8px', cursor: 'pointer' }}
              >
                Сбросить к серверной
              </button>
            </div>
            <textarea
              value={draftJson}
              onChange={(e) => setDraftJson(e.target.value)}
              style={{ flex: 1, minHeight: '220px', fontFamily: 'monospace', fontSize: '12px', padding: '8px', borderRadius: '6px', border: '1px solid #94a3b8' }}
            />
            <button
              onClick={handlePublishToBackend}
              disabled={isLoading}
              style={{
                marginTop: '10px',
                padding: '10px',
                background: '#16a34a',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '14px',
              }}
            >
              {isLoading ? 'Отправка...' : '🚀 Опубликовать схему на Backend'}
            </button>
          </div>
        </div>

        {/* ПРАВАЯ КОЛОНКА: Графическая визуализация и Итератор */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#f1f5f9' }}>
          {/* Панель симуляции переходов (Паттерн Итератор) */}
          <div style={{ padding: '12px 20px', background: '#fff', borderBottom: '1px solid #cbd5e1', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <strong style={{ fontSize: '13px', marginRight: '8px' }}>
              Симуляция (Итератор):
            </strong>

            {availableTransitions.map((tr, idx) => (
              <button
                key={idx}
                onClick={() => {
                  iterator?.next(tr.event);
                  rerender();
                }}
                style={{
                  padding: '6px 12px',
                  background: '#dbeafe',
                  color: '#1e40af',
                  border: '1px solid #93c5fd',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 'bold',
                }}
              >
                ▶ {tr.event} (в узел {tr.to})
              </button>
            ))}

            {availableTransitions.length === 0 && (
              <span style={{ fontSize: '12px', color: '#64748b' }}>Нет доступных переходов</span>
            )}

            <button
              onClick={() => {
                iterator?.reset();
                rerender();
              }}
              style={{ marginLeft: 'auto', padding: '6px 12px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}
            >
              ↺ В начало
            </button>
          </div>

          {/* Визуализация состояний и подсветка доступных переходов */}
          <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', fontSize: '12px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '12px', height: '12px', background: '#dcfce7', border: '2px solid #16a34a', display: 'inline-block', borderRadius: '3px' }} />
                Текущее состояние
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '12px', height: '12px', background: '#eff6ff', border: '2px dashed #3b82f6', display: 'inline-block', borderRadius: '3px' }} />
                Доступный переход из текущего
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px' }}>
              {schema?.states.map((st) => {
                const isCurrent = currentState?.id === st.id;
                const isReachable = !isCurrent && availableTargetIds.has(st.id);
                const nodeTransitions = schema.transitions.filter((t) => t.from === st.id);

                let borderStyle = '1px solid #cbd5e1';
                let bgStyle = '#ffffff';
                if (isCurrent) {
                  borderStyle = '2px solid #16a34a';
                  bgStyle = '#dcfce7';
                } else if (isReachable) {
                  borderStyle = '2px dashed #3b82f6';
                  bgStyle = '#eff6ff';
                }

                return (
                  <div
                    key={st.id}
                    style={{
                      width: '250px',
                      padding: '14px',
                      borderRadius: '10px',
                      background: bgStyle,
                      border: borderStyle,
                      boxShadow: isCurrent ? '0 4px 12px rgba(22, 163, 74, 0.2)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <strong style={{ fontSize: '15px' }}>{st.id} — {st.name}</strong>
                      {isCurrent && (
                        <span style={{ fontSize: '10px', background: '#16a34a', color: '#fff', padding: '2px 6px', borderRadius: '4px' }}>
                          ТЕКУЩЕЕ
                        </span>
                      )}
                      {isReachable && (
                        <span style={{ fontSize: '10px', background: '#3b82f6', color: '#fff', padding: '2px 6px', borderRadius: '4px' }}>
                          ДОСТУПНО
                        </span>
                      )}
                    </div>

                    {/* Исходящее сообщение в виде (id, сообщение) */}
                    <div style={{ fontSize: '12px', background: 'rgba(255,255,255,0.8)', padding: '8px', borderRadius: '6px', border: '1px solid #e2e8f0', marginBottom: '10px' }}>
                      <div><strong>Outgoing ID:</strong> {st.outgoing.id}</div>
                      <div><strong>Сообщение:</strong> {st.outgoing.message}</div>
                    </div>

                    {/* Список переходов из этого узла */}
                    <div style={{ fontSize: '12px', color: '#475569' }}>
                      <strong>Переходы:</strong>
                      {nodeTransitions.length === 0 ? (
                        <div style={{ color: '#94a3b8' }}>Конечное состояние</div>
                      ) : (
                        nodeTransitions.map((t, i) => (
                          <div
                            key={i}
                            style={{
                              marginTop: '4px',
                              padding: '3px 6px',
                              borderRadius: '4px',
                              background: isCurrent ? '#bbf7d0' : '#f1f5f9',
                              fontWeight: isCurrent ? 'bold' : 'normal',
                            }}
                          >
                            {t.event} → <strong>{t.to}</strong>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default APosp;