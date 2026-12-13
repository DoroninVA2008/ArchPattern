export interface StateMachineSnapshot {
  sessionId: string
  machineId: string
  schemaVersion: number
  currentState: string
  availableEvents: string[]
  availableTransitions?: TransitionDefinition[]
}

export interface NodeVisualState<T = any> {
  getBackgroundColor(): string
  getLabel(): string
  activate(ctx: T): void
  markReachable(ctx: T): void
  reset(ctx: T): void
}

export interface EventRequest {
  event: string
}

export interface EventResponse {
  status: 'SUCCESS'
  message: string
  machine: StateMachineSnapshot
}

export interface TransitionDefinition {
  event: string
  target: string
}

export interface StateDefinition {
  id: string
  transitions: TransitionDefinition[]
}

export interface StateMachineDefinition {
  id: string
  initialState: string
  states: StateDefinition[]
}

export interface SchemaMetadata {
  version: number
  machineId: string
  uploadedAt: string
  message: string
}

export interface PublishedSchema {
  version: number
  uploadedAt: string
  definition: StateMachineDefinition
}

export interface ApiError {
  status: string
  message: string
}

export interface IllegalEventError extends ApiError {
  status: 'Illegal'
  event: string
  currentState: string
  availableEvents: string[]
}
