const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:8787'
).replace(/\/$/, '')

const REQUEST_TIMEOUT = 5000

async function request(path, method = 'GET', data) {
  const controller = new AbortController()

  const timeout = setTimeout(() => {
    controller.abort()
  }, REQUEST_TIMEOUT)

  const options = {
    method,
    signal: controller.signal,
    cache: 'no-store'
  }

  if (data !== undefined) {
    options.headers = {
      'Content-Type': 'application/json'
    }

    options.body = JSON.stringify(data)
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api${path}`,
      options
    )

    if (response.status === 204) {
      return null
    }

    const payload = await response.json()

    if (!response.ok) {
      throw new Error(
        payload.error ||
        payload.message ||
        `HTTP ${response.status}`
      )
    }

    return payload.data

  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        'Сервер не відповідає. Перевірте підключення до API.'
      )
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Не вдалося підключитися до сервера. Перевірте, чи запущений API.'
      )
    }

    throw error

  } finally {
    clearTimeout(timeout)
  }
}

function resource(name) {
  const path = `/${name}`

  const itemPath = (id) =>
    `${path}/${encodeURIComponent(id)}`

  return {
    list: () => request(path),

    get: (id) => request(itemPath(id)),

    create: (data) =>
      request(path, 'POST', data),

    update: (id, data) =>
      request(itemPath(id), 'PUT', data),

    remove: (id) =>
      request(itemPath(id), 'DELETE')
  }
}

export const projectsApi = resource('projects')
export const tasksApi = resource('tasks')