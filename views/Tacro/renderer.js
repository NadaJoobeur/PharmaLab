const { ipcRenderer } = require('electron');
const path = require('path');

const basePath = process.resourcesPath;
const scriptPath = path.join(__dirname, '..', '..', 'predict_model.py');
let globalFormData = null;

function initApplication() {
  initNavigationButtons();
  initWindowControls();
  initPredictionForm();
  initResultPage();
  /*initSaveButton();*/
}

function initNavigationButtons() {
  const btnPlus = document.getElementById('btn-plus');
  const btnMoins = document.getElementById('btn-moins');
  const btnRetour = document.getElementById('btn-retour');
 const btnRetour1 = document.getElementById('btn-retour1');
const btnToxique = document.getElementById('btn_toxique');

  btnPlus?.addEventListener('click', () => ipcRenderer.send('go-to-page', 'plus8.html','Tacro'));
  btnMoins?.addEventListener('click', () => ipcRenderer.send('go-to-page', 'moins8.html','Tacro'));
  btnRetour1?.addEventListener('click', () => ipcRenderer.send('go-to-page', '../../index.html','Tacro'));
  btnRetour?.addEventListener('click', () => ipcRenderer.send('go-to-page', 'index.html','Tacro'));
  if (btnToxique)
    btnToxique.addEventListener('click', () => ipcRenderer.send('go-to-page', 'CnctToxique.html', 'Tacro'));

}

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

function initPredictionForm() {
  const form = document.querySelector('.prediction-form');
  if (!form) return;

  form.addEventListener('submit', async function(event) {
    event.preventDefault();

    const resultDiv = document.getElementById('loading-message');
    if (resultDiv) {
      resultDiv.style.display = "block";
      resultDiv.innerText = "Calcul en cours...";
      resultDiv.className = "loading-message";
    }

    try {
      const formData = getFormData(form);
      const currentPage = window.location.pathname.split('/').pop();
      const modelType = currentPage === 'plus8.html' ? 'model_Sup' : 'model';

      const result = await ipcRenderer.invoke('predict', {
        patientData: formData,
        modelType: modelType
      });

      console.log("Réponse brute reçue de predict :", result);

      let predictedValue;

      if (Array.isArray(result)) {
        // Si c'est un tableau, prendre le dernier élément et parser
        const lastJsonStr = result[result.length - 1];
        const parsedResult = JSON.parse(lastJsonStr);
        predictedValue = parsedResult.predicted_c0d1;
      } else {
        predictedValue = result.predicted_c0d1;
      }

      if (typeof predictedValue !== 'number' || isNaN(predictedValue)) {
        throw new Error("Réponse invalide reçue du backend");
      }

      // Formatage sécurisé
      const formattedValue = predictedValue.toFixed(2);

      // Stockage du résultat
      window.lastPredictionResult = {
        value: predictedValue,
        formatted: formattedValue,
        formData: formData,
        modelType: modelType
      };

      // Affichage du résultat dans l'élément prévu
      const predictedValueElement = document.getElementById('predicted-value');
      if (predictedValueElement) {
        predictedValueElement.textContent = formattedValue;
      }
    } catch (error) {
      console.error('Erreur:', error);
      if (resultDiv) resultDiv.innerText = "Erreur lors du calcul";
    } finally {
      if (resultDiv) resultDiv.style.display = "none";
    }
  });

  // Gestion du bouton Recommandation
  const recButton = document.querySelector('.rec-btn');
  if (recButton) {
    recButton.addEventListener('click', function() {
      if (window.lastPredictionResult) {
        ipcRenderer.send('navigate-to-result', {
          predictedValue: window.lastPredictionResult.value,
          formattedValue: window.lastPredictionResult.formatted,
          inputData: window.lastPredictionResult.formData,
          modelUsed: window.lastPredictionResult.modelType
        });
      } else {
        alert('Aucun résultat de prédiction disponible');
      }
    });
  }
}


async function initResultPage() {
  let currentPrediction = 0;
  let inputData = null;
  let modelUsed=null;

  // Attendre les données du backend
  ipcRenderer.on('display-result', (event, data) => {
    inputData = data.inputData;
    modelUsed=data.modelUsed
    console.log("Données reçues:", inputData);
  });

  // Attendre que l'utilisateur entre une valeur de dl et clique sur "Valider"
  document.getElementById('validate-dl').addEventListener('click', async () => {
    if (!inputData) {
      alert("Les données du patient ne sont pas encore chargées.");
      return;
    }

    const dl = parseFloat(document.getElementById('dl').value);
    if (isNaN(dl)) {
      alert("Veuillez entrer une valeur valide pour DL.");
      return;
    }

    inputData.delay = dl;

    const previousPage = document.referrer;
    const modelType =  modelUsed;
    console.log('Referrer:', previousPage);
    console.log('Model Type:', modelType);
    const result = await ipcRenderer.invoke('predict', {
      patientData: inputData,
      modelType: modelType
    });
    console.log("Resultat complet de la prédiction:", result);

   
currentPrediction = result.predicted_c0d1;
;
console.log("Résultat de prédiction:", currentPrediction);
document.getElementById('predicted-value1').textContent = currentPrediction.toFixed(2);


    // Listeners pour calculs de doses
    document.getElementById('calculate-dose')?.addEventListener('click', () => {
      const minTarget = parseFloat(document.getElementById('min-target').value);
      const maxTarget = parseFloat(document.getElementById('max-target').value);
      if (isNaN(minTarget) || isNaN(maxTarget) || currentPrediction === 0) {
        alert('Veuillez entrer des valeurs valides');
        return;
      }
      const meanTarget = (minTarget + maxTarget) / 2;
      const recDoseMin = minTarget / currentPrediction;
      const recDoseMax = maxTarget / currentPrediction;
      const recDoseMean = meanTarget / currentPrediction;

      document.getElementById('mean-target').textContent = meanTarget.toFixed(2);
      document.getElementById('rec-dose-min').textContent = recDoseMin.toFixed(2);
      document.getElementById('rec-dose-max').textContent = recDoseMax.toFixed(2);
      document.getElementById('rec-dose-mean').textContent = recDoseMean.toFixed(2);
    });

    // Listener pour la prédiction future
    const calculateFuturePrediction = () => {
      const proposedDose = parseFloat(document.getElementById('proposed-dose').value);
      if (isNaN(proposedDose)) {
        alert("Veuillez entrer une dose valide");
        return;
      }
      const futureC0 = proposedDose * currentPrediction;
      document.getElementById('future-prediction').textContent = futureC0.toFixed(2);
    };

    document.getElementById('calculate-prediction')?.addEventListener('click', calculateFuturePrediction);
    document.getElementById('proposed-dose')?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        calculateFuturePrediction();
      }
    });
  });
}

function getFormData(form) {
  return {
    age: parseFloat(form.age.value),
    weight: parseFloat(form.weight.value),
    gender: parseInt(form.gender.value),
    delay: parseFloat(form.delay.value),
    corticoids: parseFloat(form.corticoids.value),
    c0d1: parseFloat(form.c0.value)/parseFloat(form.d1.value),
    mmf: parseFloat(form.mmf.value)
  };
}


function showError(element, message) {
  element.innerText = message;
  element.className = "prediction-result error";
}

function collectAllData() {
  const patientId = document.getElementById('patient-id')?.value || 'unknown';
  const now = new Date();
  const dateStr = now.toLocaleDateString('fr-FR').replace(/\//g, '-');
  const timeStr = now.toLocaleTimeString('fr-FR').replace(/:/g, '-');

  const data = {
    metadata: {
      id: patientId,
      date: dateStr,
      time: timeStr,
      timestamp: now.toISOString()
    },
    patientData: globalFormData || {},
    results: {}
  };

  const resultCard = document.querySelector('.result-card1');
  if (resultCard) {
    data.results = {
      predictedValue: parseFloat(document.getElementById('predicted-value1').textContent) || null,
      minTarget: parseFloat(document.getElementById('min-target').value) || null,
      maxTarget: parseFloat(document.getElementById('max-target').value) || null,
      recommendedDoseMin: parseFloat(document.getElementById('rec-dose-min').textContent) || null,
      recommendedDoseMax: parseFloat(document.getElementById('rec-dose-max').textContent) || null,
      futurePrediction: parseFloat(document.getElementById('future-prediction').textContent) || null,
      proposedDose: parseFloat(document.getElementById('proposed-dose').value) || null
    };
  }

  return data;
}

// Fonction pour sauvegarder les données
function saveData() {
  const data = collectAllData();
  if (!data.patientData || Object.keys(data.patientData).length === 0) {
    alert('Aucune donnée patient à sauvegarder');
    return;
  }

  try {
    // Sauvegarde des données dans le localStorage (si nécessaire)
    let savedData = JSON.parse(localStorage.getItem('pharmalabData')) || [];
    savedData.push(data);
    localStorage.setItem('pharmalabData', JSON.stringify(savedData));

    // Envoi des données à l'application principale pour sauvegarde externe
    ipcRenderer.send('save-data-external', data);

    // Écoute de la réponse contenant l'emplacement de sauvegarde
    ipcRenderer.once('save-data-path', (event, savePath) => {
      // Affichage du chemin de sauvegarde dans une alerte
      alert(`Données sauvegardées avec succès !\nEmplacement de sauvegarde : ${savePath}`);
    });
  } catch (error) {
    console.error('Erreur sauvegarde:', error);
    alert('Erreur lors de la sauvegarde: ' + error.message);
  }
}


/*function initSaveButton() {
  const saveButton = document.getElementById('btn-save-all');
  if (saveButton) {
    saveButton.addEventListener('click', saveData);
  }
}*/
document.addEventListener('DOMContentLoaded', () => {
  initPredictionForm(); // Réattacher tes événements de formulaire
});

window.addEventListener('DOMContentLoaded', initApplication);
btnRetour1?.addEventListener('click', () => {
  ipcRenderer.send('go-to-page', '../../index.html','Tacro');
  setTimeout(() => {
    resetForm();  // Réinitialiser le formulaire
  }, 100); // Légère temporisation pour permettre à la page de se recharger
});
window.addEventListener('DOMContentLoaded', initApplication);
btnRetour?.addEventListener('click', () => {
  ipcRenderer.send('go-to-page', 'index.html','Tacro');
  setTimeout(() => {
    resetForm();  // Réinitialiser le formulaire
  }, 100); // Légère temporisation pour permettre à la page de se recharger
});

