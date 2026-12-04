import { Component, type ReactNode } from 'react';

export class CabinetErrorBoundary extends Component<{ children: ReactNode; message: string }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="cabinet-start" style={{ background: '#f4f6fc', color: '#172033' }}>
      <h1>Carnet</h1>
      <p role="alert">{this.props.message}</p>
      <button type="button" onClick={() => window.location.reload()}>Попробовать ещё раз</button>
    </main>;
  }
}
