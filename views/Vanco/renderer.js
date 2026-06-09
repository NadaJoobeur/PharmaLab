const { ipcRenderer } = require('electron');
const path = require('path');

const basePath = process.resourcesPath;
const scriptPath = path.join(__dirname, '..', '..', 'predict_model.py');
const { spawn } = require('child_process');

function initApplication() {
  initNavigationButtons();
  initWindowControls();
  initPredictionForm();
  initResultPage();
  // initSaveButton(); // si tu en as besoin
}

function initNavigationButtons() {
  const btnPlus = document.getElementById('btn-plus');
  const btnMoins = document.getElementById('btn-moins');
  const btnRetour1 = document.getElementById('btn-retour1');
  const btnRetour2 = document.getElementById('btn-retour2');
  const btnRec = document.getElementById('btn-recommendation');
  const btnVanco = document.getElementById('btn_vanco');
  const btnToxique = document.getElementById('btn_toxique');
  const btnRetour = document.getElementById('btn-retour'); // ajouté si tu l'utilises

  if (btnPlus)
    btnPlus.addEventListener('click', () => ipcRenderer.send('go-to-page', '../../index.html', 'Vanco'));
  if (btnMoins)
    btnMoins.addEventListener('click', () => ipcRenderer.send('go-to-page', '../../index.html', 'Vanco'));
  if (btnRetour1)
    btnRetour1.addEventListener('click', () => ipcRenderer.send('go-to-page', '../../index.html', 'Vanco'));
  if (btnRetour2)
    btnRetour2.addEventListener('click', () => ipcRenderer.send('go-to-page', 'index.html', 'Vanco'));
  if (btnRec)
    btnRec.addEventListener('click', () => ipcRenderer.send('go-to-page', 'resultVanco.html', 'Vanco'));
  if (btnVanco)
    btnVanco.addEventListener('click', () => ipcRenderer.send('go-to-page', 'vanco.html', 'Vanco'));
  if (btnToxique)
    btnToxique.addEventListener('click', () => ipcRenderer.send('go-to-page', 'CnctToxique.html', 'Vanco'));
  if (btnRetour)
    btnRetour.addEventListener('click', () => ipcRenderer.send('go-to-page', '../Concentration-Toxique/index.html', 'Vanco'));
}

function initWindowControls() {
  const btnMinimize = document.getElementById('btn-minimize');
  const btnMaximize = document.getElementById('btn-maximize');
  const btnClose = document.getElementById('btn-close');

  if (btnMinimize)
    btnMinimize.addEventListener('click', () => ipcRenderer.send('minimize-window'));
  if (btnMaximize)
    btnMaximize.addEventListener('click', () => ipcRenderer.send('maximize-window'));
  if (btnClose)
    btnClose.addEventListener('click', () => ipcRenderer.send('close-window'));
}

function initPredictionForm() {
  // Écoute des champs liés à ClCréat
  ['c0', 'age', 'weight'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', calculateClCreat);
  });

  document.querySelectorAll('input[name="gender"]').forEach(radio => {
    radio.addEventListener('change', calculateClCreat);
  });

  // Calcul de l'AUC automatiquement (deux éléments ont le même calcul)
  const c1Input = document.getElementById('c1');
  if (c1Input) {
    c1Input.addEventListener('input', () => {
      const concentration = parseFloat(c1Input.value);
      if (!concentration || concentration <= 0) {
        ['auc_result', 'c0d1'].forEach(id => {
          const elem = document.getElementById(id);
          if (elem) elem.textContent = "--";
        });
        return;
      }
      const auc = concentration * 24;
      ['auc_result', 'c0d1'].forEach(id => {
        const elem = document.getElementById(id);
        if (elem) elem.textContent = auc.toFixed(2) + " mg·h/L";
      });
    });
  }

  // Événement sur le bouton de prédiction
  const predictBtn = document.getElementById('predict-btn');
  if (predictBtn) {
    predictBtn.addEventListener('click', function (e) {
      e.preventDefault();

      const age = parseFloat(document.getElementById('age').value);
      const weight = parseFloat(document.getElementById('weight').value);
      const gender = document.querySelector('input[name="gender"]:checked')?.value;
      const corticoids = parseFloat(document.getElementById('corticoids').value);
      const c1 = parseFloat(document.getElementById('c1').value);
      const auc_result_text = document.getElementById('auc_result').textContent;
      const auc_result = parseFloat(auc_result_text);
      const c0 = parseFloat(document.getElementById('c0').value);
      const clcreat_result_text = document.getElementById('clcreat_result').textContent;
      const clcreat_result = parseFloat(clcreat_result_text);

      if (!age || !weight || !gender || !corticoids || !c1 || isNaN(auc_result) || !c0 || isNaN(clcreat_result)) {
        alert("Veuillez remplir tous les champs correctement.");
        return;
      }

      const patientData = { age, weight, gender, corticoids, c1, auc_result, c0, clcreat_result };
      console.log("Données envoyées au script Python:", patientData);

      const pythonProcess = spawn('python', [scriptPath, JSON.stringify(patientData), 'vanco']);

  let result = '';

pythonProcess.stdout.on('data', (data) => {
  result += data.toString();
});

pythonProcess.stderr.on('data', (data) => {
  console.error(`stderr: ${data.toString()}`);
});

pythonProcess.on('close', (code) => {
  try {
    console.log("STDOUT brut (raw):", JSON.stringify(result));

    const firstBrace = result.indexOf('{');
    const lastBrace = result.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1) {
      throw new Error("JSON mal formé : accolades non trouvées");
    }
    const jsonString = result.substring(firstBrace, lastBrace + 1);

    const output = JSON.parse(jsonString);

    if (output.status === 'success') {
      const prediction = output.prediction;
      document.getElementById('clvanco-value').textContent = prediction.toFixed(2) + " L/h";

      const dose = parseFloat(document.getElementById('corticoids').value);
      const concentration = parseFloat(document.getElementById('c1').value);
      const volume = dose / concentration;
      const ke = prediction / volume;

      document.getElementById('volume-value').textContent = volume.toFixed(2) + " L";
      document.getElementById('ke-value').textContent = ke.toFixed(2) + " h⁻¹";
    } else {
      alert(`Erreur: ${output.message}`);
    }
  } catch (err) {
    console.error("Erreur parsing JSON:", err);
    console.error("Contenu reçu:", result);
    alert('Erreur interne (parsing JSON).');
  }
  });

    });
  }
}

function initResultPage() {
  // Si tu as du code pour la page résultat, sinon tu peux laisser vide
}

function calculateClCreat() {
  const age = parseFloat(document.getElementById('age').value);
  const weight = parseFloat(document.getElementById('weight').value);
  const creat = parseFloat(document.getElementById('c0').value);
  const gender = document.querySelector('input[name="gender"]:checked')?.value;

  if (!age || !weight || !creat || !gender) {
    const elem = document.getElementById('clcreat_result');
    if (elem) elem.textContent = "--";
    return;
  }

  let clCreat;
  if (gender === "1") {
    clCreat = ((1.23 * weight) * (140 - age)) / creat;
  } else if (gender === "2") {
    clCreat = ((1.04 * weight) * (140 - age)) / creat;
  }
  const elem = document.getElementById('clcreat_result');
  if (elem) elem.textContent = clCreat.toFixed(2) + " mL/min";
}

// Reset form si tu as une fonction resetForm
function resetForm() {
  const form = document.querySelector('form');
  if (form) form.reset();

  // Remise à zéro des résultats affichés
  ['clvanco-value', 'volume-value', 'ke-value', 'auc_result', 'c0d1', 'clcreat_result'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = "--";
  });
}

// Attachement événements reset avec timeout pour éviter des erreurs quand boutons non définis
window.addEventListener('DOMContentLoaded', () => {
  initApplication();

  // Liste des boutons pouvant déclencher un reset + navigation
  [
    'btnRetour', 'btnRetour1', 'btnRetour2', 'btnVanco', 'btnRec'
  ].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', () => {
        setTimeout(() => {
          resetForm();
        }, 100);
      });
    }
  });
});
