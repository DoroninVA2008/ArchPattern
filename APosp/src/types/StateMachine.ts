export interface OutgoingMessage {
  id: string;
  message: string;
}

export interface StateNode {
  id: string;
  name: string;
  outgoing: OutgoingMessage;
}

export interface Transition {
  from: string;
  to: string;
  event: string;
}

export interface StateMachineSchema {
  version?: string;
  initialStateId: string;
  states: StateNode[];
  transitions: Transition[];
}

export interface ApiPublishResponse {
  success: boolean;
  version: string;
  message: string;
  schema?: StateMachineSchema;
  source: 'MOCK_BACKEND' | 'REAL_BACKEND';
}