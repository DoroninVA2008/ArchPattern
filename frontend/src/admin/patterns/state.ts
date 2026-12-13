import type { NodeVisualState, StateDefinition } from '../../types'

export class InactiveNodeState implements NodeVisualState<GraphNodeContext> {
  public getBackgroundColor(): string {
    return '#ffffff'
  }
  public getLabel(): string {
    return 'Ожидание'
  }
  public activate(ctx: GraphNodeContext): void {
    ctx.setState(new ActiveNodeState())
  }
  public markReachable(ctx: GraphNodeContext): void {
    ctx.setState(new ReachableNodeState())
  }
  public reset(): void {}
}

export class ReachableNodeState implements NodeVisualState<GraphNodeContext> {
  public getBackgroundColor(): string {
    return '#dbeafe'
  }
  public getLabel(): string {
    return 'Доступно'
  }
  public activate(ctx: GraphNodeContext): void {
    ctx.setState(new ActiveNodeState())
  }
  public markReachable(): void {}
  public reset(ctx: GraphNodeContext): void {
    ctx.setState(new InactiveNodeState())
  }
}

export class ActiveNodeState implements NodeVisualState<GraphNodeContext> {
  public getBackgroundColor(): string {
    return '#dcfce7'
  }
  public getLabel(): string {
    return 'Активно'
  }
  public activate(): void {}
  public markReachable(ctx: GraphNodeContext): void {
    ctx.setState(new ReachableNodeState())
  }
  public reset(ctx: GraphNodeContext): void {
    ctx.setState(new InactiveNodeState())
  }
}

export class GraphNodeContext {
  public readonly definition: StateDefinition
  private visualState: NodeVisualState<GraphNodeContext> = new InactiveNodeState()

  constructor(definition: StateDefinition) {
    this.definition = definition
  }

  public setState(state: NodeVisualState<GraphNodeContext>): void {
    this.visualState = state
  }

  public activate(): void {
    this.visualState.activate(this)
  }

  public markReachable(): void {
    this.visualState.markReachable(this)
  }

  public reset(): void {
    this.visualState.reset(this)
  }

  public renderCard(): HTMLDivElement {
    const card = document.createElement('div')
    card.style.padding = '10px'
    card.style.margin = '6px 0'
    card.style.borderRadius = '6px'
    card.style.border = '1px solid #cbd5e1'
    card.style.color = '#0f172a'
    card.style.background = this.visualState.getBackgroundColor()

    const transitionsText =
      this.definition.transitions.map((trt) => `${trt.event} → ${trt.target}`).join(', ') || 'нет переходов'

    card.innerHTML = `<strong>${this.definition.id}</strong> [${this.visualState.getLabel()}] — Переходы: ${transitionsText}`
    return card
  }
}