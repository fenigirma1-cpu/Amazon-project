import { initRouter } from './lib/router.js';
import { initStore } from './lib/store.js';
import { renderHeader } from './components/header.js';
import { renderFooter } from './components/footer.js';
import './styles/main.css';
import './styles/responsive.css';

async function boot() {
  const app = document.getElementById('app');
  const header = await renderHeader();
  const footer = renderFooter();

  app.innerHTML = '';
  app.appendChild(header);

  await initStore();
  initRouter();
  app.appendChild(footer);
}

boot();
