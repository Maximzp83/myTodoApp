<script setup lang="ts">
import AppLogo from '@/components/AppLogo.vue'

// What Notivo is, beside the sign-in form. The name is not a heading: the top bar has it.
</script>

<template>
  <div class="auth-hero">
    <AppLogo class="auth-hero__logo" :size="56" />
    <p class="auth-hero__title">Notivo</p>
    <p class="auth-hero__tagline">Notes and tasks in one calm place.</p>
    <ul class="auth-hero__points">
      <li>Notes in tabs, as a list or as cards</li>
      <li>Tasks with categories and priorities</li>
      <li>On every device, in light and dark</li>
    </ul>
    <!-- A picture of a note and a task list, drawn with CSS. -->
    <div class="auth-hero__preview" aria-hidden="true">
      <div class="auth-hero__card auth-hero__card--note">
        <span class="auth-hero__bar auth-hero__bar--title" />
        <span class="auth-hero__bar" />
        <span class="auth-hero__bar" />
        <span class="auth-hero__bar auth-hero__bar--short" />
      </div>
      <div class="auth-hero__card auth-hero__card--tasks">
        <span class="auth-hero__task">
          <span class="auth-hero__check auth-hero__check--done" />
          <span class="auth-hero__bar" />
        </span>
        <span class="auth-hero__task">
          <span class="auth-hero__check auth-hero__check--critical" />
          <span class="auth-hero__bar" />
        </span>
        <span class="auth-hero__task">
          <span class="auth-hero__check auth-hero__check--high" />
          <span class="auth-hero__bar auth-hero__bar--short" />
        </span>
      </div>
    </div>
  </div>
</template>
