import fs from "node:fs";
import YAML from 'yaml'
import _ from "lodash"


declare global {
    var enableHttpAPIs: boolean

    var config: {
        m2m_tokens: Record<string, string>[];
        database: object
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
        m2m_tokens: config["m2m-tokens"],
        database: config.database,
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

export function getConfig(key: string, fallback?: any) {
    key = key.replaceAll('-', '_')
    const currentConfig = getLoadedConfig(global.config, key);

    if (currentConfig === undefined) {
        return typeof fallback === 'function' ? fallback() : fallback
    } else {
        return currentConfig
    }
}

function getLoadedConfig(currentConfig: any, key: string) {
    const chunks = []
    if (key.includes('.')) {
        chunks.push(key.substring(0, key.indexOf('.')))
    }
    chunks.push(key.substring(key.indexOf('.') + 1))
    if (chunks.length === 1) {
        return currentConfig[chunks[0]]
    }

    return getLoadedConfig(currentConfig[chunks[0]], chunks[1])
}

export function canStartHttpServer() {
    return global.enableHttpAPIs
}