
import { getDatabase } from './database'

export async function deleteTaskRecord(id) {
  const taskId = Number(id)

  if (
    !Number.isSafeInteger(taskId) ||
    taskId <= 0
  ) {
    throw new Error('Некоректний ID завдання.')
  }

  const db = await getDatabase()

  const tx = db.transaction('tasks', 'readwrite')
  const store = tx.objectStore('tasks')

  const task = await store.get(taskId)

  if (!task) {
    await tx.done
    return false
  }

  await store.delete(taskId)
  await tx.done

  return true
}
