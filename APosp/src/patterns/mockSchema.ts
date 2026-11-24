import type { StateMachineSchema } from '../types/stateMachine'

export const initialMockSchema: StateMachineSchema = {
  initialStateId: '1',
  states: [
    {
      id: '1',
      name: 'login',
      outgoing: { id: 'out_101', message: 'Пользователь авторизован в системе' },
    },
    {
      id: '2',
      name: 'load_dashboard',
      outgoing: { id: 'out_102', message: 'Данные аналитики загружены' },
    },
    {
      id: '3',
      name: 'logout',
      outgoing: { id: 'out_103', message: 'Сессия завершена, токен удален' },
    },
  ],
  transitions: [
    { from: '1', to: '2', event: 'AUTH_OK' },
    { from: '2', to: '3', event: 'CLICK_EXIT' },
    { from: '3', to: '1', event: 'RELOGIN' },
  ],
};