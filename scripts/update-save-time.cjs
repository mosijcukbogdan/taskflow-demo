
const fs = require('fs')
const path = require('path')
const os = require('os')

const file = path.resolve(
  __dirname,
  '../src/pages/TasksPage.vue'
)

const oldCode =
  "return 'Усі зміни збережено в цьому браузері.'"

const lines = [
  'return persistenceState.lastSavedAt',
  "      ? 'Усі зміни збережено в цьому браузері. Останнє збереження: ' +",
  "        new Date(persistenceState.lastSavedAt).toLocaleString('uk-UA')",
  "      : 'Усі зміни збережено в цьому браузері.'"
]

try {
  const content = fs.readFileSync(file, 'utf8')

  if (content.length < 5000 || content.includes('\0')) {
    throw new Error('Файл пошкоджений або порожній.')
  }

  if (content.includes('Останнє збереження:')) {
    console.log('Час збереження вже додано.')
    process.exit(0)
  }

  if (content.split(oldCode).length !== 2) {
    throw new Error('Потрібний рядок не знайдено.')
  }

  const backup = path.join(
    os.tmpdir(),
    `TaskFlow-TasksPage-${Date.now()}.vue`
  )

  fs.copyFileSync(file, backup)

  const newline = content.includes('\r\n')
    ? '\r\n'
    : '\n'

  const updated = content.replace(
    oldCode,
    lines.join(newline)
  )

  fs.writeFileSync(file, updated, 'utf8')

  console.log('УСПІШНО! Час збереження додано.')
  console.log('Резервна копія:', backup)
} catch (error) {
  console.error('Помилка:', error.message)
  process.exitCode = 1
}
