import { Component } from 'react'

// Swallows render/effect failures from decorative canvases so a broken
// visual can never take the whole page down with it.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    // Intentionally silent: the fallback is simply nothing.
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null
    return this.props.children
  }
}
