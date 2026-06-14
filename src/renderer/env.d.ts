import type { OpenClawAPI } from '../preload/index'

declare global {
  interface Window {
    openclaw: OpenClawAPI
  }
}

export {}
