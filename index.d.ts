export interface KumoServer {
  readonly endpoint: string;
  close(): Promise<void>;
}
export declare function startKumo(options?: { port?: number }): Promise<KumoServer>;
