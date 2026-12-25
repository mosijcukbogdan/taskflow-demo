
<template>
  <f7-toolbar bottom tabbar class="app-tabbar">
    <f7-link
      href="/"
      :class="{ 'app-link-active': active === 'home' }"
    >
      <f7-icon f7="house_fill" />
      <span class="app-tab-label">Головна</span>
    </f7-link>

    <f7-link
      href="/tasks/"
      :class="{ 'app-link-active': active === 'tasks' }"
    >
      <f7-icon f7="square_list_fill" />
      <span class="app-tab-label">Завдання</span>
    </f7-link>

    <f7-link
      href="/server-data/"
      :class="{ 'app-link-active': active === 'server-data' }"
    >
      <f7-icon f7="cloud_fill" />
      <span class="app-tab-label">Серверні дані</span>
    </f7-link>

    <f7-link
      href="/about/"
      :class="{ 'app-link-active': active === 'about' }"
    >
      <f7-icon f7="info_circle_fill" />
      <span class="app-tab-label">Про застосунок</span>
    </f7-link>

    <f7-link
      href="/settings/"
      :class="{ 'app-link-active': active === 'settings' }"
    >
      <f7-icon f7="gear_alt_fill" />
      <span class="app-tab-label">Налаштування</span>
    </f7-link>
  </f7-toolbar>
</template>

<script setup>
defineProps({
  active: {
    type: String,
    required: true
  }
})
</script>

<style scoped>
.app-tabbar :deep(a) {
  flex: 1 1 0;
  min-width: 0;
}

.app-tab-label {
  display: block;
  max-width: 100%;
  text-align: center;
  overflow-wrap: anywhere;
}

@media (max-width: 480px) {
  .app-tab-label {
    font-size: 10px;
    line-height: 1.2;
  }
}
</style>
