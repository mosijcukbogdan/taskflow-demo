
<script setup>
import { onMounted, ref } from 'vue'
import { getDatabase } from '../services/database'

const tasksCount = ref(0)
const projectsCount = ref(0)
const lastSavedAt = ref(null)
const loading = ref(true)
const error = ref('')

async function loadDatabaseInfo() {
  loading.value = true
  error.value = ''

  try {
    const db = await getDatabase()

    const tx = db.transaction(
      ['tasks', 'projects', 'metadata'],
      'readonly'
    )

    const [tasks, projects, savedAt] =
      await Promise.all([
        tx.objectStore('tasks').count(),
        tx.objectStore('projects').count(),
        tx.objectStore('metadata').get('lastSavedAt')
      ])

    await tx.done

    tasksCount.value = tasks
    projectsCount.value = projects
    lastSavedAt.value = savedAt
      ? new Date(savedAt).toLocaleString('uk-UA')
      : 'Ще немає запису'
  } catch (err) {
    console.error('Помилка IndexedDB:', err)

    error.value =
      'Не вдалося отримати інформацію з IndexedDB.'
  } finally {
    loading.value = false
  }
}

onMounted(loadDatabaseInfo)
</script>

<template>
  <f7-page name="settings">
    <f7-navbar
      title="Налаштування"
      back-link="Назад"
    />

    <div class="settings-container">
      <section class="settings-header">
        <p class="settings-label">
          TASKFLOW / SETTINGS
        </p>

        <h1>Налаштування</h1>

        <p>
          Інформація про локальну базу даних
          TaskFlow.
        </p>
      </section>

      <section class="settings-panel">
        <h2>Локальне сховище</h2>

        <p>
          Дані отримуються безпосередньо
          з IndexedDB.
        </p>

        <div
          v-if="loading"
          class="settings-message"
        >
          Завантаження інформації…
        </div>

        <div
          v-else-if="error"
          class="settings-error"
        >
          {{ error }}
        </div>

        <template v-else>
          <div class="settings-grid">
            <div class="settings-card">
              <span>Збережено завдань</span>

              <strong>
                {{ tasksCount }}
              </strong>
            </div>

            <div class="settings-card">
              <span>Збережено проєктів</span>

              <strong>
                {{ projectsCount }}
              </strong>
            </div>
          </div>

          <div class="settings-detail">
            <span>Назва бази:</span>
            <strong>taskflow-db</strong>
          </div>

          <div class="settings-detail">
            <span>Технологія:</span>
            <strong>IndexedDB</strong>
          </div>

          <div class="settings-detail">
            <span>Останнє збереження:</span>
            <strong>{{ lastSavedAt }}</strong>
          </div>
        </template>

        <button
          type="button"
          class="settings-refresh"
          :disabled="loading"
          @click="loadDatabaseInfo"
        >
          Оновити інформацію
        </button>
      </section>
    </div>
  </f7-page>
</template>

<style scoped>
.settings-container {
  box-sizing: border-box;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px;
  color: #eaf4ff;
}

.settings-header,
.settings-panel {
  padding: 28px;
  margin-bottom: 24px;
  background: #13243a;
  border: 1px solid #29435f;
  border-radius: 20px;
}

.settings-label {
  color: #48c5f4;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 2px;
}

.settings-header h1 {
  margin: 16px 0;
  color: #ffffff;
  font-size: 32px;
}

.settings-panel h2 {
  margin: 0 0 12px;
  color: white;
  font-size: 24px;
}

.settings-header p,
.settings-panel p {
  color: #bdd0e8;
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin: 24px 0;
}

.settings-card {
  padding: 24px;
  background: #1b344f;
  border: 1px solid #365776;
  border-radius: 15px;
}

.settings-card span {
  display: block;
  margin-bottom: 14px;
  color: #c7dcf4;
}

.settings-card strong {
  color: #50caff;
  font-size: 36px;
}

.settings-detail {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 10px;
  padding: 16px 0;
  border-bottom: 1px solid #36506b;
}

.settings-detail span {
  color: #b8cee8;
}

.settings-detail strong {
  color: white;
}

.settings-refresh {
  width: 100%;
  margin-top: 24px;
  padding: 14px;
  background: #168fbd;
  border: 1px solid #39afe0;
  border-radius: 10px;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

.settings-refresh:disabled {
  opacity: 0.5;
}

.settings-message {
  margin-top: 20px;
}

.settings-error {
  margin-top: 20px;
  color: #ffaaaa;
}

@media (max-width: 600px) {
  .settings-container {
    padding: 14px;
  }

  .settings-header,
  .settings-panel {
    padding: 20px;
  }

  .settings-grid {
    grid-template-columns: 1fr;
  }
}
</style>