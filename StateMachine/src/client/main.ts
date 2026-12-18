import { StateView } from '../shared/types'
import { Iterator } from './patterns/iterator'
import { Facade } from './patterns/facade'
import { ObServer } from './patterns/observer'

const sessionInfoEl = document.getElementById("session-info")!
const currentStateEl = document.getElementById("current-state")!
const transitionsListEl = document.getElementById("transitions-list")!
const manualInputEl = document.getElementById("manual-event-input") as HTMLInputElement 
const manualSendBtn = document.getElementById("manual-send-btn")!
const statusMessageEl = document.getElementById("status-message")!
const schemaFileInput = document.getElementById("schema-file-input") as HTMLInputElement
const reloadBtn = document.getElementById("reload-btn")!
const reloadStatusEl = document.getElementById("reload-status")!

const api = new Facade()
const store = new ObServer()

async function handleSendEvent(eventName: string) {
    const current = store.getState() 

        if (!current) return

    const response = await api.sendEvent(current.sessionId, eventName)
        store.setState(response.state)
            statusMessageEl.textContent = response.message
        
        if (!response.ok) {
            statusMessageEl.style.color = 'red'
        }
             
            else if (response.ok) {
                statusMessageEl.style.color = 'green'
            }
}

store.subscribe((state: StateView) => {
    sessionInfoEl.textContent = `Сессия: ${state.sessionId} | Схема: ${state.schemaName} (v${state.schemaVersion})`
    currentStateEl.textContent = state.currentStateId

    transitionsListEl.replaceChildren()

    const iter = new Iterator(state.availableTransitions)

    while (iter.hasNext()) {
        const tr = iter.next()
        const btn = document.createElement('button')
            btn.type = 'button'
            btn.textContent = `${tr.event} → ${tr.target}`
            btn.style.marginRight = '8px'
            btn.addEventListener('click', 
                () => handleSendEvent(tr.event))
                transitionsListEl.append(btn)
    }
})

manualSendBtn.addEventListener('click', () => {
    const eventName = manualInputEl.value.trim()

        if (eventName !== '') { 
            handleSendEvent(eventName)
        }
})

reloadBtn.addEventListener('click', async () => {
    const file = schemaFileInput.files?.[0]

        if (!file) return

        const text = await file.text()

        const res = await api.reloadSchema(text, file.name)
            reloadStatusEl.textContent = res.message
})

async function init() {
  const initialState = await api.startSession()
    store.setState(initialState)
}

init()