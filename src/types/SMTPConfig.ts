export type SMTPConfig = {
    host: string,
    port: number,
    username?: string,
    password?: string,
    'use-ssl'?: boolean
}