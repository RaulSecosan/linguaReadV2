export async function retryRead(read, { timeout = 12000, attempts = 2, delay = 400 } = {}) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    let timer;
    try {
      return await Promise.race([Promise.resolve().then(read), new Promise((_, reject) => {
        timer = setTimeout(() => { const error = new Error('Conexiunea dureaza prea mult. Poti reincerca fara sa reincarci pagina.'); error.code = 'read-timeout'; reject(error); }, timeout);
      })]);
    } catch (error) {
      if (!['read-timeout', 'unavailable', 'deadline-exceeded', 'network-request-failed'].includes(error.code) || attempt === attempts - 1) throw error;
    } finally { clearTimeout(timer); }
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
  }
}
