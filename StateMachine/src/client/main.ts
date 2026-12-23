import { StateView } from '../shared/types'
import { Iterator } from './patterns/iterator'
import { Facade } from './patterns/facade'
import { ObServer } from './patterns/observer'

const sessionsListEl = document.getElementById('sessions-list')!
const sessionInfoEl = document.getElementById("session-info")!
const currentStateEl = document.getElementById("current-state")!
const transitionsListEl = document.getElementById("transitions-list")!
const historyEl = document.getElementById("history-list")!
const manualInputEl = document.getElementById("manual-event-input") as HTMLInputElement 
const manualSendBtn = document.getElementById("manual-send-btn")!
const statusMessageEl = document.getElementById("status-message")!
const reloadBtn = document.getElementById("reload-btn")!
const cloneBtn = document.getElementById("clone-btn")!
const reloadStatusEl = document.getElementById("reload-status")!

const api = new Facade()
const store = new ObServer()

async function handleSendEvent(eventName: string) {
    const current = store.getState() 

    if (!current) return

        const response = await api.sendEvent(current.sessionId, eventName)

        const statusText = response.ok ? 'Успех' : 'Ошибка'
            store.addHistory(`[${statusText}] Событие "${eventName}" -> состояние "${response.state.currentStateId}" (${response.message})`)
                store.setState(response.state)
                    statusMessageEl.textContent = response.message
            
            if (!response.ok) {
                statusMessageEl.style.color = 'red'
            }
                
                else if (response.ok) {
                    statusMessageEl.style.color = 'green'
                }
}

async function handleSwitchSession(sessionId: string) {
    const view = await api.getSessionState(sessionId)
        store.setState(view)
}

store.subscribe((state: StateView) => {
    sessionInfoEl.textContent = `Сессия: ${state.sessionId} | Схема: ${state.schemaName} (v${state.schemaVersion})`
    currentStateEl.textContent = state.currentStateId

    transitionsListEl.replaceChildren()
    sessionsListEl.replaceChildren()

    const sessIter = new Iterator<StateView>(store.getSessions())

    while (sessIter.hasNext()) {
        const s = sessIter.next()

        const sessionBtn = document.createElement('button')
            sessionBtn.innerHTML = `Сессия ${s.sessionId.slice(0, 6)} [v${s.schemaVersion}, Состояние: ${s.currentStateId}]`
                sessionBtn.addEventListener("click", 
                    async () => {
                        handleSwitchSession(s.sessionId)
                    }
                )
                
        if (s.sessionId === state.sessionId) sessionBtn.disabled = true
            
            sessionsListEl.append(sessionBtn)
            sessionBtn.style.marginRight = '8px'
    }

    const iter = new Iterator(state.availableTransitions)

    while (iter.hasNext()) {
        const tr = iter.next()
        const btn = document.createElement('button')
            btn.type = 'button'
            btn.textContent = `${tr.event} -> ${tr.target}`
            btn.style.marginRight = '8px'
            btn.addEventListener('click', 
                () => handleSendEvent(tr.event))
                transitionsListEl.append(btn)
    }

    historyEl.replaceChildren()

    const histIter = new Iterator<string>(store.getHistory())

    while (histIter.hasNext()) {
        const itemText = histIter.next()
        const li = document.createElement('li')
            li.textContent = itemText
                historyEl.append(li)
    }
})

manualSendBtn.addEventListener('click', () => {
    const eventName = manualInputEl.value.trim()

        if (eventName !== '') { 
            handleSendEvent(eventName)
        }
})

reloadBtn.addEventListener('click', async () => {
    const res = await api.reloadSchema('schema-v2.json')
        reloadStatusEl.textContent = res.message
})

cloneBtn.addEventListener('click', async () => {
    const current = store.getState()

        if (!current) return

        const clonedState = await api.cloneSession(current.sessionId)
            store.addHistory(`Создан клон сессии ${clonedState.sessionId} в состоянии "${clonedState.currentStateId}"`)
            store.setState(clonedState)
})

async function init() {
    const initialState = await api.startSession()
        store.setState(initialState)
}

init()