const { ipcRenderer } = require('electron');

// Lier les boutons de fenêtre
function initWindowControls() {
  document.getElementById('btn-minimize')?.addEventListener('click', () => {
    ipcRenderer.send('minimize-window');
  });

  document.getElementById('btn-maximize')?.addEventListener('click', () => {
    ipcRenderer.send('maximize-window');
  });

  document.getElementById('btn-close')?.addEventListener('click', () => {
    ipcRenderer.send('close-window');
  });
}

// Lier les événements au chargement
window.addEventListener('DOMContentLoaded', () => {
  initWindowControls();

  // Navigation médicaments
  const meds = document.querySelectorAll('.medicament-item');
  meds.forEach((item) => {
    item.addEventListener('click', () => {
      const med = item.textContent.trim().toLowerCase().replace(/\s+/g, '-');
      window.location.href = `views/${med}/index.html`;
    });
  });
});
