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
  initialStateId: string;
  states: StateNode[];
  transitions: Transition[];
}

export interface ProcessResult {
  state: StateNode;
  outgoing: OutgoingMessage;
  processedBy: 'LEGACY_ENGINE' | 'MODERN_ENGINE';
}