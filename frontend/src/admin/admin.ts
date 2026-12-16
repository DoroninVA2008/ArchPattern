import type { StateMachineDefinition } from '../types'
import { SchemaProtoType } from './patterns/prototype'
import { SchemaIterator } from './patterns/iterator'
import { AdminStrangler } from './patterns/strangler'
import { GraphNodeContext } from './patterns/state'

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
const applyJsonBtn = document.getElementById('apply-btn')

const strangler = new AdminStrangler()
let currentSchema: StateMachineDefinition | null = null
let iterator: SchemaIterator | null = null
let nodeContexts: Map<string, GraphNodeContext> = new Map()

const showMessage = (text: string): void => {
  if (adminResult) adminResult.textContent = text
}

const renderGraph = (): void => {
  if (!graphContainer || !previewTransitionsEl || !currentSchema || !iterator) return

  graphContainer.replaceChildren()
  previewTransitionsEl.replaceChildren()

  const activeState = iterator.current()
  const available = iterator.getAvailableTransitions()

  for (const av of available) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.textContent = `${av.event} → ${av.target}`
    btn.style.marginLeft = '6px'
    btn.addEventListener('click', () => {
      iterator?.next(av.event)
      renderGraph()
    })
    previewTransitionsEl.append(btn)
  }

  for (const nc of nodeContexts.values()) {
    nc.reset()
  }

  for (const av of available) {
    nodeContexts.get(av.target)?.markReachable()
  }

  if (activeState) {
    nodeContexts.get(activeState.id)?.activate()
  }

  for (const nc of nodeContexts.values()) {
    graphContainer.append(nc.renderCard())
  }
}

const applySchemaToUI = (definition: StateMachineDefinition, version?: number): void => {
  currentSchema = definition
  iterator = new SchemaIterator(definition)

  nodeContexts = new Map()
  for (const ds of definition.states) {
    nodeContexts.set(ds.id, new GraphNodeContext(ds))
  }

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

const handleLoadLatest = async (): Promise<void> => {
  try {
    const published = await strangler.getLatestPublished()
    applySchemaToUI(published.definition, published.version)
    showMessage(`Загружена схема v${published.version}`)
  } catch (err: any) {
    showMessage(err.message || 'Ошибка загрузки схемы с сервера')
  }
}

function parseRulesText(rawText: string, fileName: string): StateMachineDefinition {
  const lines = rawText.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0)

  if (lines.length === 0) {
    throw new Error('Файл пустой')
  }

  const statesMap = new Map<string, { id: string; transitions: { event: string; target: string }[] }>()
  let initialState = ''

  const ensureState = (id: string) => {
    if (!statesMap.has(id)) {
      statesMap.set(id, { id, transitions: [] })
    }

      return statesMap.get(id)!
  }

  for (const line of lines) {
    const parts = line.split(':').map(p => p.trim())

  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new Error(`Некорректная строка: "${line}". Ожидается формат источник:событие:таргет`)
  }

  const [source, event, target] = parts

  if (!initialState) { 
    initialState = source
  }

  const sourceState = ensureState(source)
    const exists = sourceState.transitions.some((t) => t.event === event)

    if (exists) {
      throw new Error(`Дублирующееся событие "${event}" в состоянии "${source}"`)
    }

    sourceState.transitions.push({ event, target })

      ensureState(target)
  }

  return {
    id: fileName.replace(/\.[^/.]+$/, '') || 'imported-machine',
    initialState,
    states: Array.from(statesMap.values()),
  }
}

schemaFileInput?.addEventListener('change', (e) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (ev) => {
    const content = (ev.target?.result as string) ?? ''
    try {
      let parsed: StateMachineDefinition

      if (content.trim().startsWith('{')) {
        parsed = JSON.parse(content)
      } else {
        parsed = parseRulesText(content, file.name)
      }

      applySchemaToUI(parsed)
      showMessage(`Файл "${file.name}" загружен в предпросмотр`)
    } catch (err: any) {
      showMessage(err?.message || 'Ошибка: некорректный файл схемы')
    }
  }
  reader.readAsText(file)
})

applyJsonBtn?.addEventListener('click', () => {
  if (!schemaEditor) return
  try {
    const edited: StateMachineDefinition = JSON.parse(schemaEditor.value)
    applySchemaToUI(edited)
    showMessage('Изменения из JSON применены к графу')
  } catch {
    showMessage('Ошибка: некорректный синтаксис JSON в редакторе')
  }
})

cloneStateBtn?.addEventListener('click', () => {
  if (!currentSchema || !iterator) return
  const activeState = iterator.current()
  if (!activeState) return

  const proto = new SchemaProtoType(currentSchema)
  const clonedSchema = proto.clone()
  const clonedNode = proto.cloneState(activeState.id)

  if (clonedNode) {
    clonedSchema.states.push(clonedNode)
    for (const cs of clonedSchema.states) {
      if (cs.id === activeState.id) {
        cs.transitions.push({
          event: `to${clonedNode.id}`,
          target: clonedNode.id,
        })
      }
    }

    applySchemaToUI(clonedSchema)
    showMessage(`Паттерн Прототип: склонировано состояние "${clonedNode.id}"`)
  }
})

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

useRealApiCheckbox?.addEventListener('change', (e) => {
  strangler.setUseRealApi((e.target as HTMLInputElement).checked)
  handleLoadLatest()
})

loadLatestBtn?.addEventListener('click', handleLoadLatest)

resetPreviewBtn?.addEventListener('click', () => {
  iterator?.reset()
  renderGraph()
})

handleLoadLatest()