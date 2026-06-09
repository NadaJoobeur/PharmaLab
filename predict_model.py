import pickle
import sys
import json
import numpy as np
from pathlib import Path
import joblib

def load_model(model_type):
    """Charge le modèle approprié selon le type"""

    print(f"load_model appelé avec: {model_type}", file=sys.stderr)

    if model_type in ['model', 'model_Sup']:
        model_filename = 'models/model_Sup.pkl' if model_type == 'model_Sup' else 'models/model.pkl'
        model_path = Path(__file__).parent / model_filename
    elif model_type == 'vanco':
        model_filename = 'models/vanco.pkl'
        model_path = Path(__file__).parent / model_filename
    else:
        print(json.dumps({"status": "error", "message": f"Type de modèle inconnu: {model_type}"}))
        sys.exit(1)

    print(f"Chemin du modèle résolu: {model_path}", file=sys.stderr)

    if not model_path.exists():
        print(json.dumps({
            "status": "error",
            "message": f"Fichier modèle {model_filename} introuvable à l'emplacement: {model_path}",
            "model_used": model_type
        }))
        sys.exit(1)

    try:
        with open(model_path, 'rb') as f:
            model = joblib.load(f)
        print(f"Modèle chargé avec succès: {model_filename}", file=sys.stderr)
    except Exception as e:
        print(json.dumps({
            "status": "error",
            "message": f"Erreur lors du chargement du modèle: {str(e)}",
            "model_used": model_type
        }))
        sys.exit(1)

    if not hasattr(model, 'predict'):
        print(json.dumps({
            "status": "error",
            "message": f"Modèle {model_filename} invalide: méthode 'predict' manquante",
            "model_used": model_type
        }))
        sys.exit(1)

    return model

def validate_input_data(data):
    """Valide les données d'entrée"""
    required_keys = ['age', 'weight', 'gender', 'delay', 'corticoids', 'c0d1', 'mmf']
    
    if not all(key in data for key in required_keys):
        missing = [k for k in required_keys if k not in data]
        raise ValueError(f"Champs manquants: {missing}")

    try:
        features = [
            float(data['age']),
            float(data['weight']),
            int(data['gender']),
            float(data['delay']),
            float(data['corticoids']),
            float(data['c0d1']),
            float(data['mmf'])
        ]
    except (ValueError, TypeError) as e:
        raise ValueError(f"Erreur de conversion des données: {str(e)}")

    return np.array([features])

def validate_input_data1(data):
    """Valide les données d'entrée pour la prédiction de Clvanco"""

    required_keys = [
        'age',
        'weight',
        'gender',
        'corticoids',
        'c1',
        'auc_result',
        'c0',
        'clcreat_result'
    ]

    if not all(key in data for key in required_keys):
        missing = [k for k in required_keys if k not in data]
        raise ValueError(f"Champs manquants: {missing}")

    try:
        features = [
            float(data['age']),
            float(data['weight']),
            int(data['gender']),
            float(data['corticoids']),
            float(data['c1']),
            float(data['auc_result']),
            float(data['c0']),
            float(data['clcreat_result'])
        ]
    except (ValueError, TypeError) as e:
        raise ValueError(f"Erreur de conversion des données: {str(e)}")

    return np.array([features])

def main():
    try:
        print("sys.argv:", sys.argv, file=sys.stderr)

        if len(sys.argv) < 2:
            raise ValueError("Arguments manquants: données patient et type de modèle requis")

        patient_data = json.loads(sys.argv[1])
        model_type = sys.argv[2] if len(sys.argv) > 2 else 'model'

        if model_type not in ['model', 'model_Sup', 'vanco']:
            raise ValueError("Type de modèle invalide. Options: 'model', 'model_Sup' ou 'vanco'")

        model = load_model(model_type)

        if model_type == 'vanco':
            input_features = validate_input_data1(patient_data)
        else:
            input_features = validate_input_data(patient_data)

        prediction = float(model.predict(input_features)[0])

        print(json.dumps({
            'status': 'success',
            'prediction': prediction,
            'model_used': model_type
        }))

    except Exception as e:
        print(json.dumps({
            'status': 'error',
            'message': str(e),
            'model_used': sys.argv[2] if len(sys.argv) > 2 else 'model'
        }))
        sys.exit(1)

if __name__ == "__main__":
    main()
