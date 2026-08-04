// ===========================================================
// ALI DEVECI — PORTFOLIO
// ===========================================================

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Mobile nav toggle ---------- */
const navToggle = document.getElementById('navToggle');
const mainNav = document.querySelector('.main-nav');

navToggle.addEventListener('click', () => {
  const isOpen = mainNav.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', isOpen);
});

mainNav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
});

/* ---------- GitHub repos: live fetch ---------- */
const GITHUB_USERNAME = 'alidvc';
const MAX_REPOS = 6;

const projectsGrid = document.getElementById('projectsGrid');
const projectsStatus = document.getElementById('projectsStatus');

const langColors = {
  JavaScript: '#E8A33D',
  Python: '#4FA1C9',
  Swift: '#E8A33D',
  HTML: '#4FA1C9',
  CSS: '#E8A33D',
  Java: '#4FA1C9',
  PHP: '#4FA1C9',
  'C#': '#E8A33D',
  C: '#4FA1C9',
  Dart: '#4FA1C9'
};

function formatDate(iso){
  const d = new Date(iso);
  return d.toLocaleDateString('tr-TR', { year: 'numeric', month: 'short' });
}

function renderRepoCard(repo){
  const card = document.createElement('a');
  card.className = 'project-card';
  card.href = repo.html_url;
  card.target = '_blank';
  card.rel = 'noopener';

  const name = document.createElement('span');
  name.className = 'project-name';
  name.textContent = repo.name;

  const desc = document.createElement('p');
  desc.className = 'project-desc';
  desc.textContent = repo.description || 'Açıklama eklenmemiş.';

  const meta = document.createElement('div');
  meta.className = 'project-meta';

  if (repo.language) {
    const langWrap = document.createElement('span');
    langWrap.className = 'project-lang';
    const dot = document.createElement('span');
    dot.className = 'lang-dot';
    dot.style.background = langColors[repo.language] || '#93A69C';
    langWrap.appendChild(dot);
    langWrap.appendChild(document.createTextNode(repo.language));
    meta.appendChild(langWrap);
  }

  const stars = document.createElement('span');
  stars.textContent = `★ ${repo.stargazers_count}`;
  meta.appendChild(stars);

  const updated = document.createElement('span');
  updated.textContent = formatDate(repo.updated_at);
  meta.appendChild(updated);

  card.appendChild(name);
  card.appendChild(desc);
  card.appendChild(meta);
  return card;
}

async function loadRepos(){
  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=100`
    );

    if (!res.ok) {
      throw new Error(`GitHub API ${res.status}`);
    }

    const repos = await res.json();

    const filtered = repos
      .filter(r => !r.fork)
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .slice(0, MAX_REPOS);

    if (filtered.length === 0) {
      projectsStatus.textContent = 'Henüz herkese açık bir depo bulunamadı. GitHub profilinden takip edebilirsin.';
      return;
    }

    projectsStatus.remove();
    filtered.forEach(repo => projectsGrid.appendChild(renderRepoCard(repo)));

  } catch (err) {
    projectsStatus.textContent = 'Depolar şu anda yüklenemedi. GitHub profilini doğrudan ziyaret edebilirsin →';
    console.error('GitHub repos could not be loaded:', err);
  }
}

loadRepos();

/* ---------- Reveal sections on scroll ---------- */
const revealTargets = document.querySelectorAll('.section');

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

revealTargets.forEach(section => {
  section.style.opacity = '0';
  section.style.transform = 'translateY(24px)';
  section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  revealObserver.observe(section);
});