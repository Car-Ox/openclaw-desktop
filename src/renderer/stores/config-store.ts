import { create } from 'zustand'
import type { OpenClawConfig, ModelConfig } from '../types'

interface ConfigState {
  config: OpenClawConfig | null
  models: ModelConfig[]
  installedSkills: string[]
  gatewayPort: number
  gatewayToken: string
  isLoading: boolean
  error: string | null

  loadConfig: () => Promise<void>
  getModelAlias: (modelId: string) => string
  getInstalledSkills: () => string[]
}

export const useConfigStore = create<ConfigState>((set, get) => ({
  config: null,
  models: [],
  installedSkills: [],
  gatewayPort: 18789,
  gatewayToken: '',
  isLoading: false,
  error: null,

  loadConfig: async () => {
    set({ isLoading: true, error: null })
    try {
      const config = await window.openclaw.loadConfig()
      if (!config) {
        set({ isLoading: false, error: 'No config found' })
        return
      }

      // Extract models from providers
      const models: ModelConfig[] = []
      const providers: Record<string, { baseUrl?: string; apiKey?: string; models?: Array<{ id: string; name?: string }> }> =
        config.models?.providers ?? {}

      // Also read agent defaults for model aliases
      const agentModels = config.agents?.defaults?.models as Record<string, { alias?: string }> | undefined

      for (const [providerId, provider] of Object.entries(providers)) {
        for (const model of provider.models ?? []) {
          const agentOverride = agentModels?.[`${providerId}/${model.id}`]
          models.push({
            id: `${providerId}/${model.id}`,
            name: agentOverride?.alias || model.name || model.id,
            provider: providerId,
            model: model.id,
            alias: agentOverride?.alias
          })
        }
      }

      set({
        config,
        models,
        installedSkills: get().getInstalledSkills(),
        gatewayPort: config.gateway?.port ?? 18789,
        gatewayToken: config.gateway?.auth?.token ?? '',
        isLoading: false
      })
    } catch (e) {
      set({ isLoading: false, error: (e as Error).message })
    }
  },

  getModelAlias: (modelId: string) => {
    const { models } = get()
    const model = models.find(m => m.id === modelId || m.model === modelId)
    return model?.name || modelId
  },

  getInstalledSkills: () => {
    const { config } = get()
    const skills: string[] = []

    // First try to get skills from plugin entries (plugins loaded as skills)
    const entries = config?.plugins?.entries ?? {}
    for (const [key, entry] of Object.entries(entries)) {
      if (entry?.enabled !== false) {
        skills.push(key)
      }
    }

    // Also check agents.defaults for skill info
    const agents = config?.agents
    if (agents && typeof agents === 'object') {
      // Some configs store skill snapshots here
    }

    return skills
  }
}))
