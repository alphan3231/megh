<script setup lang="ts">
// The Megh ecosystem on the home page, top to bottom: who calls the app, the
// tooling beside it, @meghjs/core, the plugin packages, and the services
// underneath. Pulses run down the connectors (requests) and back up
// (responses). The layers rise in when the diagram scrolls into view.
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { withBase } from 'vitepress';

const root = ref<HTMLElement>();
const visible = ref(false);
let observer: IntersectionObserver | undefined;

onMounted(() => {
  if (!('IntersectionObserver' in window)) {
    visible.value = true;
    return;
  }
  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        visible.value = true;
        observer?.disconnect();
      }
    },
    { threshold: 0.1 },
  );
  if (root.value) observer.observe(root.value);
});
onBeforeUnmount(() => observer?.disconnect());

const clients = [
  { name: 'Browsers', text: 'Megh Template pages, or Vue, React and Svelte through Inertia' },
  { name: 'API clients', text: 'REST endpoints with OpenAPI docs and typed validation' },
  { name: 'Mobile apps', text: 'Sign in with the provider SDK, then call the API with a JWT' },
  { name: 'AI assistants', text: 'Claude Code, Cursor and VS Code over MCP' },
];

const tooling = [
  {
    pkg: '@meghjs/cli',
    link: '/cli/basic',
    items: ['new · serve · build', 'make:* generators', 'scaffold:domain · auth · rbac', 'migrate · db:seed', 'worker:run · monit', 'upgrade codemods'],
  },
  {
    pkg: '@meghjs/mcp',
    link: '/ai/mcp',
    items: ['live docs for agents', 'inspect routes and models', 'scaffold from the editor'],
  },
];

const coreGroups = [
  { name: 'HTTP', items: ['Controllers', 'Features', 'Middleware', 'Validation', 'OpenAPI', 'Versioning'] },
  { name: 'Container', items: ['Dependency injection', 'Config', 'Request context', 'Plugins'] },
  { name: 'Security', items: ['Authentication', 'Authorization', 'Gates', 'Sessions', 'Hashing', 'Rate limits'] },
  { name: 'Frontend', items: ['Megh Template', 'Vite', 'Inertia'] },
  { name: 'Background', items: ['Queues', 'Workers', 'Events', 'Messaging outbox', 'Scheduler', 'Mail', 'Notifications'] },
  { name: 'Operations', items: ['Socket.IO', 'Caching', 'Storage', 'Logging', 'Tracing', 'Monitor', 'Health'] },
];

const plugins = [
  {
    pkg: '@meghjs/orm',
    link: '/advanced/orm',
    use: 'app.useMeghORM()',
    text: 'Typed models and queries',
    stack: ['Models', 'ModelQuery', 'Relations', 'Schema · migrations · seeders'],
    base: 'on Kysely',
  },
  {
    pkg: '@meghjs/oauth',
    link: '/advanced/oauth',
    use: 'app.useOAuth()',
    text: 'Social sign-in for server, SPA and mobile apps',
    stack: ['Google', 'GitHub', 'Microsoft', 'Apple', 'Facebook', 'X', 'Discord', 'LinkedIn'],
    base: 'any OpenID Connect provider',
  },
  {
    pkg: '@meghjs/ai',
    link: '/ai/tools',
    use: '@Tool · @Agent',
    text: 'Routes as guarded LLM tools, durable agents',
    stack: ['@Tool routes', '@Agent loops', 'step and token limits'],
    base: 'agents run on Megh queues',
  },
];

const infra = [
  { name: 'Runtime', items: ['Node.js 22+', 'Fastify'] },
  { name: 'Databases', items: ['PostgreSQL', 'MySQL', 'SQLite', 'SQL Server'] },
  { name: 'Brokers', items: ['Redis', 'RabbitMQ', 'Kafka'] },
  { name: 'Storage', items: ['Local', 'S3', 'GCS', 'Azure'] },
  { name: 'Telemetry', items: ['OpenTelemetry'] },
  { name: 'LLMs', items: ['Anthropic', 'OpenAI'] },
];
</script>

<template>
  <section ref="root" class="eco" :class="{ visible }" aria-label="The Megh ecosystem">
    <!-- 1. Clients -->
    <div class="layer" style="--i: 0">
      <header><span class="tag">clients</span><span class="sub">who talks to your app</span></header>
      <div class="cards four">
        <div v-for="(c, n) in clients" :key="c.name" class="card" :style="{ '--j': n }">
          <strong>{{ c.name }}</strong>
          <p>{{ c.text }}</p>
        </div>
      </div>
    </div>

    <div class="bus" style="--i: 1" aria-hidden="true">
      <span class="label left">HTTP · WebSocket · MCP</span>
      <span class="wire"><i class="pulse down" /><i class="pulse up" /></span>
      <span class="label right">responses</span>
    </div>

    <!-- 2. Core, with the tooling beside it -->
    <div class="middle">
      <div class="layer core" style="--i: 2">
        <header>
          <span class="tag hot">@meghjs/core</span>
          <span class="sub">the framework, on Fastify</span>
        </header>
        <div class="groups">
          <div v-for="(g, n) in coreGroups" :key="g.name" class="group" :style="{ '--j': n }">
            <span class="group-name">{{ g.name }}</span>
            <div class="pills">
              <span v-for="item in g.items" :key="item" class="pill">{{ item }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="tooling">
        <a
          v-for="(t, n) in tooling"
          :key="t.pkg"
          class="layer tool"
          :href="withBase(t.link)"
          :style="{ '--i': 3 + n }"
        >
          <span class="link-wire" aria-hidden="true"><i /></span>
          <header><span class="tag">{{ t.pkg }}</span></header>
          <ul>
            <li v-for="item in t.items" :key="item">{{ item }}</li>
          </ul>
        </a>
      </div>
    </div>

    <div class="bus" style="--i: 4" aria-hidden="true">
      <span class="label left">plugins add use*()</span>
      <span class="wire"><i class="pulse down" /><i class="pulse up" /></span>
      <span class="label right">one DI container</span>
    </div>

    <!-- 3. Plugin packages -->
    <div class="layer" style="--i: 5">
      <header><span class="tag">plugins</span><span class="sub">install one and its use*() appears</span></header>
      <div class="cards three">
        <a
          v-for="(p, n) in plugins"
          :key="p.pkg"
          class="card plugin"
          :href="withBase(p.link)"
          :style="{ '--j': n }"
        >
          <span class="plugin-pkg">{{ p.pkg }}</span>
          <code class="plugin-use">{{ p.use }}</code>
          <p>{{ p.text }}</p>
          <div class="stack">
            <span v-for="s in p.stack" :key="s" class="stack-item">{{ s }}</span>
          </div>
          <span class="plugin-base">{{ p.base }}</span>
        </a>
      </div>
    </div>

    <div class="bus" style="--i: 6" aria-hidden="true">
      <span class="label left">SQL · jobs · events</span>
      <span class="wire"><i class="pulse down" /><i class="pulse up" /></span>
      <span class="label right">rows · results</span>
    </div>

    <!-- 4. Infrastructure -->
    <div class="layer infra" style="--i: 7">
      <div v-for="(s, n) in infra" :key="s.name" class="service" :style="{ '--j': n }">
        <span class="node" aria-hidden="true" />
        <span class="group-name">{{ s.name }}</span>
        <span class="service-items">{{ s.items.join(' · ') }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.eco {
  position: relative;
  margin: 28px 0 8px;
  padding: 28px;
  border-radius: 16px;
  background:
    radial-gradient(700px 260px at 50% 0%, rgba(58, 179, 244, 0.12), transparent 70%),
    radial-gradient(500px 240px at 50% 100%, rgba(228, 2, 5, 0.05), transparent 70%),
    var(--megh-glass);
  border: 1px solid var(--megh-edge);
  box-shadow: var(--megh-shadow);
  backdrop-filter: var(--megh-blur);
  -webkit-backdrop-filter: var(--megh-blur);
  overflow: hidden;
}
/* A faint scan line sweeping down the panel. */
.eco::before {
  content: '';
  position: absolute;
  inset: -30% 0 auto;
  height: 30%;
  background: linear-gradient(180deg, transparent, rgba(95, 212, 255, 0.06), transparent);
  animation: scan 9s linear infinite;
  pointer-events: none;
}
a {
  color: inherit;
  text-decoration: none !important;
}

/* ---------- layers ---------- */
.layer {
  position: relative;
  display: block;
  padding: 16px 18px;
  border-radius: 12px;
  border: 1px solid var(--megh-edge);
  background: var(--vp-c-bg-soft);
  opacity: 0;
  transform: translateY(18px) scale(0.98);
  filter: blur(4px);
  transition:
    opacity 0.6s ease,
    transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1),
    filter 0.6s ease,
    border-color 0.25s,
    box-shadow 0.25s;
  transition-delay: calc(var(--i) * 110ms), calc(var(--i) * 110ms), calc(var(--i) * 110ms), 0s, 0s;
}
.visible .layer,
.visible .bus {
  opacity: 1;
  transform: none;
  filter: none;
}
.layer:hover {
  border-color: var(--megh-edge-strong);
  box-shadow: 0 0 0 1px rgba(95, 212, 255, 0.2), 0 0 28px -6px rgba(58, 179, 244, 0.45);
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 12px;
}
.tag,
.group-name,
.plugin-pkg {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--vp-c-brand-1);
}
.tag.hot,
.plugin-pkg {
  text-transform: none;
  letter-spacing: 0.02em;
  font-size: 15px;
  background: var(--megh-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 8px rgba(58, 179, 244, 0.45));
}
.dark .tag.hot,
.dark .plugin-pkg {
  background-image: linear-gradient(100deg, #ffffff, #5fd4ff 50%, #3ab3f4);
}
.sub {
  font-size: 13px;
  color: var(--vp-c-text-2);
}

/* ---------- cards (clients, plugins) ---------- */
.cards {
  display: grid;
  gap: 10px;
}
.cards.four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.cards.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid var(--megh-edge);
  background: var(--vp-c-bg-elv);
  opacity: 0;
  transform: translateY(10px);
  transition:
    opacity 0.5s ease,
    transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1),
    border-color 0.2s,
    box-shadow 0.2s;
  transition-delay: calc(var(--i) * 110ms + 200ms + var(--j) * 80ms), calc(var(--i) * 110ms + 200ms + var(--j) * 80ms), 0s, 0s;
}
.visible .card {
  opacity: 1;
  transform: none;
}
.card:hover {
  border-color: var(--megh-cyan);
  box-shadow: 0 0 20px -4px rgba(95, 212, 255, 0.5);
}
a.card:hover { transform: translateY(-2px); }
.card strong {
  font-size: 15px;
  color: var(--vp-c-text-1);
}
.card p {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}

/* ---------- core and tooling ---------- */
.middle {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 230px;
  gap: 18px;
}
.layer.core {
  border-color: rgba(95, 212, 255, 0.35);
  background:
    linear-gradient(135deg, rgba(1, 106, 211, 0.14), rgba(58, 179, 244, 0.04) 60%, transparent),
    var(--vp-c-bg-soft);
  box-shadow: 0 0 40px -14px rgba(58, 179, 244, 0.65);
}
/* The core panel breathes: a slow neon pulse on its edge. */
.visible .layer.core { animation: breathe 4.5s ease-in-out 1.2s infinite; }
.groups {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px 16px;
}
.group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.group-name {
  font-size: 11px;
  color: var(--megh-label);
}
.pills {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.pill {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid var(--megh-edge);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  transition: border-color 0.2s, box-shadow 0.2s, color 0.2s;
}
.pill:hover {
  border-color: var(--megh-cyan);
  color: var(--vp-c-brand-1);
  box-shadow: 0 0 10px rgba(95, 212, 255, 0.35);
}

.tooling {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.layer.tool { flex: 1; }
.layer.tool ul {
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: var(--vp-font-family-mono);
  font-size: 11.5px;
  line-height: 1.9;
  color: var(--vp-c-text-2);
}
.layer.tool li::before {
  content: '› ';
  color: var(--megh-cyan);
}
/* A short dashed wire from each tool to the core panel, with a spark. */
.link-wire {
  position: absolute;
  left: -19px;
  top: 50%;
  width: 18px;
  height: 0;
  border-top: 1px dashed var(--megh-blue-300);
}
.link-wire i {
  position: absolute;
  top: -3px;
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--megh-cyan);
  box-shadow: 0 0 8px var(--megh-cyan);
  animation: spark 1.6s linear infinite;
}

/* ---------- plugins ---------- */
.plugin-use {
  font-family: var(--vp-font-family-mono);
  font-size: 11.5px;
  color: var(--megh-label);
}
.stack {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
}
.stack-item {
  font-size: 11.5px;
  padding: 1px 7px;
  border-radius: 999px;
  border: 1px solid rgba(58, 179, 244, 0.3);
  background: rgba(58, 179, 244, 0.06);
  color: var(--vp-c-text-1);
}
.plugin-base {
  margin-top: auto;
  padding-top: 8px;
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  color: var(--megh-label);
}
.plugin-base::before {
  content: '▾ ';
  color: var(--megh-red);
}

/* ---------- connectors ---------- */
.bus {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 14px;
  height: 46px;
  opacity: 0;
  transition: opacity 0.5s ease;
  transition-delay: calc(var(--i) * 110ms);
}
.label {
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--megh-label);
}
.label.left { text-align: right; }
.label.left::after { content: ' ↓'; color: var(--megh-cyan); }
.label.right::before { content: '↑ '; color: var(--megh-blue-300); }
.wire {
  position: relative;
  width: 2px;
  height: 100%;
  background: linear-gradient(180deg, transparent, var(--megh-blue-300), transparent);
  box-shadow: 0 0 8px rgba(58, 179, 244, 0.6);
}
.pulse {
  position: absolute;
  left: 50%;
  width: 8px;
  height: 8px;
  margin-left: -4px;
  border-radius: 999px;
}
.pulse.down {
  background: var(--megh-cyan);
  box-shadow: 0 0 10px var(--megh-cyan), 0 0 20px rgba(95, 212, 255, 0.6);
  animation: down 1.8s cubic-bezier(0.5, 0, 0.5, 1) infinite;
}
.pulse.up {
  background: #fff;
  box-shadow: 0 0 10px var(--megh-blue-300), 0 0 18px rgba(1, 131, 239, 0.7);
  animation: up 1.8s cubic-bezier(0.5, 0, 0.5, 1) infinite 0.9s;
}

/* ---------- infrastructure ---------- */
.layer.infra {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
  padding: 14px;
}
.service {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 4px;
  border-radius: 10px;
  text-align: center;
  transition: background 0.2s;
}
.service:hover { background: var(--vp-c-bg-elv); }
.service-items {
  font-size: 12px;
  line-height: 1.5;
  color: var(--vp-c-text-1);
}
/* A glowing node that hums, each a beat after the last. */
.node {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  transform: rotate(45deg);
  background: var(--megh-gradient);
  box-shadow: 0 0 12px -2px rgba(58, 179, 244, 0.5);
  animation: hum 3.2s ease-in-out infinite;
  animation-delay: calc(var(--j) * 0.35s);
}

/* ---------- motion ---------- */
@keyframes down {
  0% { top: -4px; opacity: 0; }
  15%, 85% { opacity: 1; }
  100% { top: calc(100% - 4px); opacity: 0; }
}
@keyframes up {
  0% { top: calc(100% - 4px); opacity: 0; }
  15%, 85% { opacity: 1; }
  100% { top: -4px; opacity: 0; }
}
@keyframes spark {
  0% { left: 13px; opacity: 0; }
  20%, 80% { opacity: 1; }
  100% { left: 0; opacity: 0; }
}
@keyframes scan {
  to { transform: translateY(450%); }
}
@keyframes hum {
  0%, 100% { box-shadow: 0 0 10px -2px rgba(58, 179, 244, 0.4); }
  50% { box-shadow: 0 0 22px 2px rgba(95, 212, 255, 0.8); }
}
@keyframes breathe {
  0%, 100% { box-shadow: 0 0 40px -14px rgba(58, 179, 244, 0.65); }
  50% { box-shadow: 0 0 56px -10px rgba(95, 212, 255, 0.85); }
}

/* ---------- smaller screens ---------- */
@media (max-width: 959px) {
  .middle { grid-template-columns: minmax(0, 1fr); }
  .tooling { flex-direction: row; }
  .link-wire { display: none; }
  .groups { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .layer.infra { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 639px) {
  .eco { padding: 14px; }
  .cards.four,
  .cards.three,
  .groups { grid-template-columns: minmax(0, 1fr); }
  .tooling { flex-direction: column; }
  .layer.infra { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .label { font-size: 10px; }
}

@media (prefers-reduced-motion: reduce) {
  .eco::before,
  .pulse,
  .node,
  .link-wire i,
  .visible .layer.core { animation: none; }
  .pulse { display: none; }
  .layer,
  .bus,
  .card { transition: none; opacity: 1; transform: none; filter: none; }
}
</style>
