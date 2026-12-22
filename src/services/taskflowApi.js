
const API_BASE_URL =
  import.meta.env.VITE_TASKFLOW_API_URL ||
  'http://127.0.0.1:8787'

// Стандартний час очікування — 8 секунд
const DEFAULT_TIMEOUT = 8000

// Загальна функція для HTTP-запитів
export async function apiRequest(path, options = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT,
    ...requestOptions
  } = options

  const controller = new AbortController()

  const timeoutId = setTimeout(() => {
    controller.abort()
  }, timeoutMs)

  try {
    const response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        ...requestOptions,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(requestOptions.body
            ? { 'Content-Type': 'application/json' }
            : {}),
          ...requestOptions.headers
        }
      }
    )

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      const error = new Error(
        data?.message ||
        data?.error ||
        'Помилка API'
      )

      error.status = response.status
      error.details = data

      throw error
    }

    return data

  } catch (error) {
    // Окремо обробляємо перевищення часу
    if (error.name === 'AbortError') {
      const timeoutError = new Error(
        `Сервер не відповів протягом ${timeoutMs} мс.`
      )

      timeoutError.code = 'API_TIMEOUT'
      throw timeoutError
    }

    // Інші помилки залишаємо без змін
    throw error

  } finally {
    clearTimeout(timeoutId)
  }
}

// Перевірка доступності сервера
export function getHealth(options = {}) {
  return apiRequest('/api/health', options)
}

// Отримання списку завдань
export function getTasks({
  status = '',
  search = '',
  priority = '',
  limit = null,
  offset = null
} = {}) {
  const params = new URLSearchParams()

  if (status) {
    params.set('status', status)
  }

  if (search) {
    params.set('q', search)
  }

  if (priority) {
    params.set('priority', priority)
  }

  if (limit !== null) {
    params.set('limit', String(limit))
  }

  if (offset !== null) {
    params.set('offset', String(offset))
  }

  const query = params.toString()

  return apiRequest(
    `/api/tasks${query ? `?${query}` : ''}`
  )
}

// Отримання завдання за ID
export function getTask(id) {
  return apiRequest(
    `/api/tasks/${encodeURIComponent(id)}`
  )
}

// Перевірка даних нового завдання
export function validateTask(task) {
  return apiRequest('/api/tasks/validate', {
    method: 'POST',
    body: JSON.stringify(task)
  })
}

// Отримання статистики із сервера
export function getStats() {
  return apiRequest('/api/stats')
}
