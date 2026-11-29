import type { StateMachine } from '../types/StateMachine'

export var ApiServer = 'http://localhost:8080'

export const MockSchema: StateMachine = {
  version: '1.0',
  initialStateId: '1',
  states: [
    {
      id: '1',
      name: 'login',
      outGo: { 
        id: 'm1',
        message: 'Вход выполнен'
      },
    },
    {
      id: '2',
      name: 'logout',
      outGo: { 
        id: 'm2',
        message: 'Выход успешен'
      },
    },
    {
      id: '3',
      name: 'refresh',
      outGo: { 
        id: 'm3',
        message: 'Обновление завершено'
      },
    },
    
  ],
  transitions: [
    { from: '1', to: '3', event: 'ReFresh_tOKen' },
    { from: '3', to: '2', event: 'Click_Exit' },
    { from: '2', to: '1', event: 'Log_In' },
  ],
}