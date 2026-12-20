declare module 'pg' {
  interface ClientOptions {
    host: string
    port: number
    user: string
    database: string
    password: string
    ssl: false
    connectionTimeoutMillis: number
  }
  interface QueryResult {
    rows: unknown[][]
  }
  class Client {
    constructor(options: ClientOptions)
    connect(): Promise<void>
    query(options: {text: string; rowMode: 'array'}): Promise<QueryResult>
    end(): Promise<void>
  }
  const pg: {Client: typeof Client}
  export default pg
}
