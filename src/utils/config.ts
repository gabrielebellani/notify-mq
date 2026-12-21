import fs from "node:fs";
import YAML from 'yaml'
import _ from "lodash"


export type ServiceConfig = {
    "m2m-token"?: string
    templates?: string
    email?: {
        from?: string
        "allowed-senders"?: string[]
    }
}

declare global {
    var enableHttpAPIs: boolean

    var config: {
        services: Record<string, ServiceConfig | null>
        database: object
        smtp: object
        templates?: { dir?: string }
    };
}

export async function loadConfigurationFile() {
    const useCustomConfig = await assertConfigurationFileExists()
    if (!useCustomConfig) {
        console.warn('Notify-mq configuration file not found! Falling back to default vale. !! No HTTP APIs available !!')
    }

    global.enableHttpAPIs = useCustomConfig

    const customConfig = useCustomConfig
        ? YAML.parse(fs.readFileSync('./private/config.yml', 'utf8'))
        : {}
    const file = YAML.parse(fs.readFileSync('./defaults/config/config.yml', 'utf8'))

    const config = _.merge(file, customConfig)

    global.config = {
        services: config.services ?? {},
        database: config.database,
        smtp: config.smtp,
        templates: config.templates,
    }
}

async function assertConfigurationFileExists(): Promise<boolean> {
    try {
        await fs.promises.access('./private/config.yml');
        return true
    } catch {
        return false
    }
}

export function getConfig<T>(key: string, fallback?: any): T{
    const currentConfig = _.get(global.config, key)

    if (currentConfig === undefined) {
        return typeof fallback === 'function' ? fallback() : fallback
    } else {
        return currentConfig
    }
}

export function getServiceConfig<T>(service: string, key: string, fallback?: any): T {
    return getConfig<T>(`services.${service}.${key}`, fallback)
}

export function canStartHttpServer() {
    return global.enableHttpAPIs
}