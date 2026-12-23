import { Component, type ReactNode } from 'react';
import { showError } from './errors';

/** Without a boundary React would leave an empty page behind. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    showError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
