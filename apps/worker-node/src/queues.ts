import { QueuePayloads, type QueueName } from "@vigia/schemas";

/**
 * Registro de las colas que consume worker-node (SDD §3.3 / §6.1).
 * En Fase 0 los handlers son stubs declarados; la implementación real se
 * conecta a pgmq en fases posteriores. Mantener este registro como única
 * fuente de verdad de qué colas atiende este worker.
 */
export const NODE_QUEUES: QueueName[] = [
  "q_discover",
  "q_download",
  "q_hash",
  "q_manifest",
  "q_timestamp",
  "q_llm",
  "q_alert",
];

export type QueueHandler<Q extends QueueName> = (
  payload: ReturnType<(typeof QueuePayloads)[Q]["parse"]>,
) => Promise<void>;

/** Placeholder de handler — lanza si se invoca antes de implementarse. */
function notImplemented(queue: QueueName): QueueHandler<QueueName> {
  return async () => {
    throw new Error(`handler de ${queue} aún no implementado (Fase 0)`);
  };
}

export const handlers: { [Q in QueueName]?: QueueHandler<Q> } = {
  q_discover: notImplemented("q_discover"),
  q_download: notImplemented("q_download"),
  q_hash: notImplemented("q_hash"),
  q_manifest: notImplemented("q_manifest"),
  q_timestamp: notImplemented("q_timestamp"),
  q_llm: notImplemented("q_llm"),
  q_alert: notImplemented("q_alert"),
};
