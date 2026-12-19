import { Component, ReactNode } from 'react';

interface State {
  error: Error | null;
  info: string | null;
}

interface Props {
  children: ReactNode;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, info: null };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary]', error, info);
    this.setState({ info: info.componentStack ?? null });
  }

  reset = () => this.setState({ error: null, info: null });

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            padding: 24,
            background: '#1c2025',
            color: '#e8ebed',
            fontFamily: 'monospace',
            fontSize: 13,
            overflow: 'auto',
            zIndex: 9999,
          }}
        >
          <h2 style={{ color: '#c44c4c', marginTop: 0 }}>渲染错误</h2>
          <pre style={{ whiteSpace: 'pre-wrap' }}>
            {this.state.error.name}: {this.state.error.message}
          </pre>
          {this.state.info && (
            <details style={{ marginTop: 12 }}>
              <summary>组件栈</summary>
              <pre style={{ whiteSpace: 'pre-wrap' }}>{this.state.info}</pre>
            </details>
          )}
          <button onClick={this.reset} style={{ marginTop: 12 }}>
            重试
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
