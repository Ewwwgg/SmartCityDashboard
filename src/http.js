export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch(path, {
      method, credentials: 'same-origin',
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError('Не вдалося підключитися до сервера.', 0);
  }
  if (response.status === 204) return null;
  const type = response.headers.get('Content-Type') ?? '';
  const result = type.includes('application/json') ? await response.json() : null;
  if (!response.ok || result === null) throw new ApiError(result?.error ?? result?.message ?? 'Сервер не зміг виконати запит.', response.status);
  return result;
}
