// shows the language picked in the game (#tr / #en), English otherwise
function setLang(l) { document.querySelectorAll('.lang').forEach((e) => e.classList.toggle('on', e.lang === l)); document.documentElement.lang = l; }
setLang(location.hash === '#tr' ? 'tr' : (location.hash === '#en' ? 'en' : (navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en'));
window.addEventListener('hashchange', () => setLang(location.hash.slice(1) === 'tr' ? 'tr' : 'en'));
