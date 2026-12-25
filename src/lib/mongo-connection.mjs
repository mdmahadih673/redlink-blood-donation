/**
 * @param {() => Promise<unknown>} connect
 * @returns {() => Promise<void>}
 */
export function createMongoConnection(connect) {
  /** @type {Promise<void> | undefined} */
  let connection;

  return function ensureConnected() {
    if (!connection) {
      connection = Promise.resolve()
        .then(connect)
        .then(() => undefined)
        .finally(() => {
          connection = undefined;
        });
    }

    return connection;
  };
}
