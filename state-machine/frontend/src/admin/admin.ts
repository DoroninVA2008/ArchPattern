import type { StateMachineDefinition } from '../types'
import { SchemaProtoType } from './patterns/prototype'
import { SchemaIterator } from './patterns/iterator'
import { AdminStrangler } from './patterns/strangler'

const versionEl = document.getElementById('published-version')
const machineIdEl = document.getElementById('published-machine-id')
const loadLatestBtn = document.getElementById('load-latest')
const useRealApiCheckbox = document.getElementById('use-real-api') as HTMLInputElement | null
const schemaFileInput = document.getElementById('schema-file') as HTMLInputElement | null
const cloneStateBtn = document.getElementById('clone-state')
const publishSchemaBtn = document.getElementById('publish-schema')
const schemaEditor = document.getElementById('schema-editor') as HTMLTextAreaElement | null
const adminResult = document.getElementById('admin-result')
const resetPreviewBtn = document.getElementById('reset-preview')
const previewTransitionsEl = document.getElementById('preview-transitions')
const graphContainer = document.getElementById('graph-container')

const strangler = new AdminStrangler()
let currentSchema: StateMachineDefinition | null = null
let iterator: SchemaIterator | null = null

const showMessage = (text: string): void => {
  if (adminResult) adminResult.textContent = text
}

// Отрисовка карточек состояний и подсветка переходов
const renderGraph = (): void => {
  if (!graphContainer || !previewTransitionsEl || !currentSchema || !iterator) return

  graphContainer.replaceChildren()
  previewTransitionsEl.replaceChildren()

  const activeState = iterator.current()
  const available = iterator.getAvailableTransitions()
  const availableTargets: string[] = available.map((t) => t.target)

  // Кнопки доступных переходов (Итератор)
  for (const tr of available) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.textContent = `${tr.event} → ${tr.target}`
    btn.style.marginLeft = '6px'
    btn.addEventListener('click', () => {
      iterator?.next(tr.event)
      renderGraph()
    })
    previewTransitionsEl.append(btn)
  }

  // Карточки состояний
  for (const st of currentSchema.states) {
    const isCurrent = st.id === activeState?.id
    const isReachable = !isCurrent && availableTargets.includes(st.id)

    const card = document.createElement('div')
    card.style.padding = '10px'
    card.style.margin = '6px 0'
    card.style.borderRadius = '6px'
    card.style.border = '1px solid #cbd5e1'
    card.style.color = '#0f172a'
    card.style.background = isCurrent ? '#dcfce7' : isReachable ? '#dbeafe' : '#ffffff'

    const transitionsText =
      st.transitions.map((t) => `${t.event} → ${t.target}`).join(', ') || 'нет переходов'

    card.innerHTML = `<strong>${st.id}</strong> — Переходы: ${transitionsText}`
    graphContainer.append(card)
  }
}

// Обновление текстового редактора и графа при смене схемы
const applySchemaToUI = (definition: StateMachineDefinition, version?: number): void => {
  currentSchema = definition
  iterator = new SchemaIterator(definition)

  if (schemaEditor) {
    schemaEditor.value = JSON.stringify(definition, null, 2)
  }
  if (version !== undefined && versionEl) {
    versionEl.textContent = String(version)
  }
  if (machineIdEl) {
    machineIdEl.textContent = definition.id
  }

  renderGraph()
}

// Загрузка актуальной схемы с сервера
const handleLoadLatest = async (): Promise<void> => {
  try {
    const published = await strangler.getLatestPublished()
    applySchemaToUI(published.definition, published.version)
    showMessage(`Загружена схема v${published.version}`)
  } catch (err: any) {
    showMessage(err.message || 'Ошибка загрузки схемы с сервера')
  }
}

// Загрузка JSON-файла с компьютера пользователя
schemaFileInput?.addEventListener('change', (e) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (ev) => {
    try {
      const parsed: StateMachineDefinition = JSON.parse(ev.target?.result as string)
      applySchemaToUI(parsed)
      showMessage(`Файл "${file.name}" загружен в предпросмотр`)
    } catch {
      showMessage('Ошибка: некорректный JSON-файл')
    }
  }
  reader.readAsText(file)
})

// Клонирование текущего состояния (Паттерн Прототип)
cloneStateBtn?.addEventListener('click', () => {
  if (!currentSchema || !iterator) return
  const activeState = iterator.current()
  if (!activeState) return

  const proto = new SchemaProtoType(currentSchema)
  const clonedSchema = proto.clone()
  const clonedNode = proto.cloneState(activeState.id)

  if (clonedNode) {
    clonedSchema.states.push(clonedNode)
    for (const st of clonedSchema.states) {
      if (st.id === activeState.id) {
        st.transitions.push({
          event: `to${clonedNode.id}`,
          target: clonedNode.id,
        })
      }
    }

    applySchemaToUI(clonedSchema)
    showMessage(`Паттерн Прототип: склонировано состояние "${clonedNode.id}"`)
  }
})

// Отправка схемы на Backend
publishSchemaBtn?.addEventListener('click', async () => {
  if (!schemaEditor) return
  try {
    const parsed: StateMachineDefinition = JSON.parse(schemaEditor.value)
    const meta = await strangler.publishSchema(parsed)
    applySchemaToUI(parsed, meta.version)
    showMessage(`Успешно опубликовано! Новая версия: v${meta.version}`)
  } catch (err: any) {
    showMessage(err.message || 'Ошибка при публикации схемы')
  }
})

// Переключатель Душителя (Mock / Real API)
useRealApiCheckbox?.addEventListener('change', (e) => {
  strangler.setUseRealApi((e.target as HTMLInputElement).checked)
  handleLoadLatest()
})

loadLatestBtn?.addEventListener('click', handleLoadLatest)

resetPreviewBtn?.addEventListener('click', () => {
  iterator?.reset()
  renderGraph()
})

// Запуск при открытии страницы
handleLoadLatest()