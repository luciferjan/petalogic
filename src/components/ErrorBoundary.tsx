import { Component, type ReactNode } from 'react';
export class ErrorBoundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (<div className="page"><div className="empty"><div className="display">Something wilted.</div><p className="mono" style={{ fontSize: 12 }}>{this.state.err.message}</p><button className="btn" onClick={() => this.setState({ err: null })}>Try again</button></div></div>);
  }
}
