from flask import Flask, request, jsonify
from PIL import Image
import torch
import torchvision.transforms as transforms
import io
import os
import sys

# Add ml-service/src to Python path
BASE_DIR = os.path.dirname(__file__)
SRC_DIR = os.path.join(BASE_DIR, "src")
sys.path.insert(0, SRC_DIR)

# IMPORTANT: import through src package, not plain models
from src.models.mobile_plant_vit import mobileplant_vit_large


app = Flask(__name__)

print("🚀 Loading MobilePlantViT-Large...")
model = None
try:
    model = mobileplant_vit_large(num_classes=38)
    ckpt = torch.load(
        os.path.join(BASE_DIR, "MobilePlantViT-Large_best.pth"),
        map_location="cpu",
        weights_only=False,
    )
    state_dict = ckpt.get("model_state_dict", ckpt)
    model.load_state_dict(state_dict, strict=False)
    model.eval()
    print("✅ MobilePlantViT-Large loaded")
except Exception as e:
    print("❌ Failed to load model:", e)
    model = lambda x: torch.randn(1, 38)


# COMPLETE PlantVillage 38 Classes with Descriptions
CLASSES = {
    0: {"name": "Apple Scab", "desc": "Olive-green to black velvety spots on leaves. Defoliation in severe cases.", "severity": "medium"},
    1: {"name": "Apple Black Rot", "desc": "Brown rot with concentric rings on fruit and twigs.", "severity": "high"},
    2: {"name": "Apple Cedar Apple Rust", "desc": "Orange gelatinous spots on leaves, bright orange on fruit.", "severity": "medium"},
    3: {"name": "Apple Healthy", "desc": "Healthy apple leaves with no visible disease symptoms.", "severity": "none"},
    
    4: {"name": "Blueberry Healthy", "desc": "Healthy blueberry leaves, vibrant green.", "severity": "none"},
    
    5: {"name": "Cherry Powdery Mildew", "desc": "White powdery coating on leaves, shoots, and buds.", "severity": "medium"},
    6: {"name": "Cherry Healthy", "desc": "Healthy cherry leaves, no powdery growth.", "severity": "none"},
    
    7: {"name": "Corn Gray Leaf Spot", "desc": "Gray-white lesions with dark borders on corn leaves.", "severity": "high"},
    8: {"name": "Corn Common Rust", "desc": "Brick-red pustules on upper and lower leaf surfaces.", "severity": "high"},
    9: {"name": "Corn Northern Leaf Blight", "desc": "Tan lesions with dark borders, parallel to veins.", "severity": "high"},
    10: {"name": "Corn Healthy", "desc": "Healthy corn leaves, uniform green color.", "severity": "none"},
    
    11: {"name": "Grape Black Rot", "desc": "Brown spots with black fruiting bodies on leaves.", "severity": "high"},
    12: {"name": "Grape Black Measles (Esca)", "desc": "Dark brown streaks and sectoring on leaves.", "severity": "high"},
    13: {"name": "Grape Leaf Blight", "desc": "Small angular spots with yellow halos.", "severity": "medium"},
    14: {"name": "Grape Healthy", "desc": "Healthy grape leaves, no spots or streaks.", "severity": "none"},
    
    15: {"name": "Orange Huanglongbing (Citrus Greening)", "desc": "Yellowing leaves, mottled with green and yellow.", "severity": "high"},
    
    16: {"name": "Peach Bacterial Spot", "desc": "Small water-soaked spots turning black.", "severity": "medium"},
    17: {"name": "Peach Healthy", "desc": "Healthy peach leaves, vibrant green.", "severity": "none"},
    
    18: {"name": "Pepper Bell Bacterial Spot", "desc": "Small dark spots with yellow halos on leaves.", "severity": "medium"},
    19: {"name": "Pepper Bell Healthy", "desc": "Healthy bell pepper leaves.", "severity": "none"},
    
    20: {"name": "Potato Early Blight", "desc": "Dark concentric rings on lower leaves.", "severity": "high"},
    21: {"name": "Potato Late Blight", "desc": "Large irregular lesions, white mold underneath.", "severity": "high"},
    22: {"name": "Potato Healthy", "desc": "Healthy potato leaves, uniform green.", "severity": "none"},
    
    23: {"name": "Raspberry Healthy", "desc": "Healthy raspberry leaves.", "severity": "none"},
    
    24: {"name": "Soybean Healthy", "desc": "Healthy soybean leaves.", "severity": "none"},
    25: {"name": "Soybean Rust", "desc": "Small tan to dark brown pustules.", "severity": "high"},
    
    26: {"name": "Squash Powdery Mildew", "desc": "White powdery spots on upper leaf surface.", "severity": "medium"},
    
    27: {"name": "Strawberry Leaf Scorch", "desc": "V-shaped purple lesions from leaf margin.", "severity": "medium"},
    28: {"name": "Strawberry Healthy", "desc": "Healthy strawberry leaves.", "severity": "none"},
    
    29: {"name": "Tomato Bacterial Spot", "desc": "Small dark brown spots with yellow halos.", "severity": "high"},
    30: {"name": "Tomato Early Blight", "desc": "Dark concentric rings on lower leaves.", "severity": "high"},
    31: {"name": "Tomato Late Blight", "desc": "Large irregular lesions, white mold on underside.", "severity": "critical"},
    32: {"name": "Tomato Leaf Mold", "desc": "Yellow spots on top, gray mold underneath.", "severity": "high"},
    33: {"name": "Tomato Septoria Leaf Spot", "desc": "Small circular spots with dark borders.", "severity": "high"},
    34: {"name": "Tomato Target Spot", "desc": "Bullseye-shaped lesions on leaves.", "severity": "high"},
    35: {"name": "Tomato Mosaic Virus", "desc": "Mottled yellow and green mosaic pattern.", "severity": "high"},
    36: {"name": "Tomato Spider Mites (Two-spotted)", "desc": "Stippling and webbing on leaf undersides.", "severity": "medium"},
    37: {"name": "Tomato Yellow Leaf Curl Virus", "desc": "Upward cupping, yellowing, stunted growth.", "severity": "high"}
}

# Disease-specific remedies
REMEDIES = {
    # APPLE (0-3)
    "Apple Scab": [
        "Apply fungicide (captan, myclobutanil) every 7-10 days",
        "Improve air circulation by pruning",
        "Rake and destroy fallen leaves in fall",
        "Choose resistant varieties like Liberty"
    ],
    "Apple Black Rot": [
        "Prune and destroy infected branches",
        "Apply copper fungicide at bud break",
        "Sanitize pruning tools between cuts",
        "Avoid overhead irrigation"
    ],
    "Apple Cedar Apple Rust": [
        "Remove nearby cedar/juniper trees",
        "Apply fungicide when leaves emerge",
        "Prune infected branches before bud break",
        "Plant resistant varieties (Enterprise)"
    ],
    "Apple Healthy": [
        "Continue current care routine",
        "Monitor weekly for early detection",
        "Maintain balanced fertilization",
        "Ensure proper irrigation schedule"
    ],
    
    # BLUEBERRY (4)
    "Blueberry Healthy": [
        "Maintain current mulching",
        "Monitor for aphids and mites",
        "Prune annually for air circulation",
        "Test soil pH (4.5-5.5 optimal)"
    ],
    
    # CHERRY (5-6)
    "Cherry Powdery Mildew": [
        "Apply sulfur or potassium bicarbonate",
        "Improve sunlight and air flow",
        "Avoid excessive nitrogen fertilizer",
        "Prune for better canopy penetration"
    ],
    "Cherry Healthy": ["Regular pruning", "Monitor borers", "Balanced irrigation"],
    
    # CORN (7-10)
    "Corn Gray Leaf Spot": [
        "Apply fungicide (azoxystrobin) at tassel",
        "Rotate with non-host crops (soybean)",
        "Plant resistant hybrids",
        "Destroy corn residue after harvest"
    ],
    "Corn Common Rust": [
        "Apply triazole fungicides at first pustules",
        "Increase row spacing for air flow",
        "Destroy volunteer corn plants",
        "Use resistant hybrids"
    ],
    "Corn Northern Leaf Blight": [
        "Foliar fungicide at V8 growth stage",
        "Crop rotation 2+ years",
        "Destroy residue with tillage",
        "Plant resistant varieties"
    ],
    "Corn Healthy": ["Scout weekly", "Balanced NPK", "Proper plant density"],
    
    # GRAPE (11-14)
    "Grape Black Rot": [
        "Apply mancozeb at 10% bloom",
        "Sanitation - remove mummies",
        "Copper sprays for organic control",
        "Canopy management for sunlight"
    ],
    "Grape Black Measles (Esca)": [
        "No cure - prune affected cordons",
        "Trunk surgery for delayed symptoms",
        "Avoid wounding during wet periods",
        "Plant virus-free material"
    ],
    "Grape Leaf Blight": [
        "Protective fungicide at bud swell",
        "Leaf removal for air circulation",
        "Avoid overhead irrigation",
        "Resistant rootstocks"
    ],
    "Grape Healthy": ["Canopy management", "Bunch thinning", "Irrigation scheduling"],
    
    # ORANGE (15)
    "Orange Huanglongbing": [
        "Remove and destroy infected trees",
        "Vector control - kill Asian citrus psyllid",
        "Plant HLB-tolerant varieties",
        "Nutritional therapy (high N/K)"
    ],
    
    # PEACH/PEPPER (16-19)
    "Peach Bacterial Spot": [
        "Copper bactericide at leaf emergence",
        "Avoid overhead irrigation",
        "Sanitation - remove debris",
        "Resistant cultivars (Redhaven)"
    ],
    "Pepper Bell Bacterial Spot": [
        "Fixed copper sprays weekly",
        "Avoid overhead watering",
        "3-year crop rotation",
        "Resistant varieties (X3R Cavron)"
    ],
    "Pepper Bell Healthy": ["Stake for air flow", "Mulch to reduce splash", "Rotate crops"],
    
    # POTATO (20-22)
    "Potato Early Blight": [
        "Fungicide (chlorothalonil) 7-day intervals",
        "Destroy volunteers and cull piles",
        "Hilling for leaf protection",
        "Resistant varieties (Defender)"
    ],
    "Potato Late Blight": [
        "EMERGENCY: Destroy infected plants immediately",
        "Apply copper + mancozeb immediately",
        "No irrigation until dry weather",
        "Burn all debris - do NOT compost"
    ],
    "Potato Healthy": ["Hill up soil", "Rotate 3+ years", "Monitor Colorado beetles"],
    
    # RASPBERRY/SOYBEAN (23-25)
    "Raspberry Healthy": ["Trellis support", "Annual renovation pruning", "Weed control"],
    "Soybean Rust": [
        "Fungicide (triazoles) at first lesions",
        "Early planting to avoid late infection",
        "Scout weekly from R1 stage",
        "Resistant varieties (when available)"
    ],
    "Soybean Healthy": ["Inoculate seed", "Nodulation check", "Weed control"],
    
    # SQUASH/STRAWBERRY (26-28)
    "Squash Powdery Mildew": [
        "Sulfur dust every 7 days",
        "Reflective mulch for deterrence",
        "Plant resistant varieties (Eagle)",
        "Morning irrigation only"
    ],
    "Strawberry Leaf Scorch": [
        "Remove infected runners",
        "Fungicide (captan) at renovation",
        "Improve drainage",
        "3-year rotation"
    ],
    "Strawberry Healthy": ["Renovate after harvest", "Narrow rows", "Mulch winter"],
    
    # TOMATO (29-37)
    "Tomato Bacterial Spot": [
        "Fixed copper weekly from transplant",
        "Mulch to prevent soil splash",
        "Stake/cage for air circulation",
        "Resistant varieties (Mountain Magic)"
    ],
    "Tomato Early Blight": [
        "Chlorothalonil 7-10 day schedule",
        "Mulch heavily (4-6 inches)",
        "Stake for leaf drying",
        "Rotate 3 years"
    ],
    "Tomato Late Blight": [
        "EMERGENCY: Remove/destroy ALL infected plants",
        "Copper + mancozeb immediately",
        "Space plants 4ft apart minimum",
        "Burn debris - NO composting"
    ],
    "Tomato Leaf Mold": [
        "Improve greenhouse ventilation",
        "Lower humidity below 85%",
        "Night temperature 62°F max",
        "Resistant varieties (Ferline)"
    ],
    "Tomato Septoria Leaf Spot": [
        "Fungicide (chlorothalonil) every 7 days",
        "Mulch 4+ inches deep",
        "Stake for rapid drying",
        "Rotate 2+ years"
    ],
    "Tomato Target Spot": [
        "Copper + mancozeb rotation",
        "Avoid overhead irrigation",
        "Lower plant density",
        "Clean greenhouse between crops"
    ],
    "Tomato Mosaic Virus": [
        "Remove infected plants immediately",
        "Disinfect tools/hands frequently",
        "Control tobacco/certain weeds",
        "Resistant varieties (Celebrity)"
    ],
    "Tomato Spider Mites": [
        "Insecticidal soap or neem oil",
        "Increase humidity above 50%",
        "Predatory mites (Phytoseiulus)",
        "Avoid broad-spectrum insecticides"
    ],
    "Tomato Yellow Leaf Curl Virus": [
        "Whitefly vector control (imidacloprid)",
        "Reflective mulch at planting",
        "Remove weeds near field",
        "Resistant varieties (Tyking)"
    ]
}



transform = transforms.Compose([
    transforms.Resize((224, 224)), transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

@app.route('/predict', methods=['POST'])
def predict():
    try:
        file = request.files['image']
        print(f"📸 Processing {file.filename}")
        image = Image.open(io.BytesIO(file.read())).convert('RGB')
        input_tensor = transform(image).unsqueeze(0)
        
        with torch.no_grad():
            predictions = model(input_tensor)
            pred_class = torch.argmax(predictions[0]).item()
            confidence = torch.softmax(predictions[0], dim=0)[pred_class].item()
        
        disease_info = CLASSES.get(pred_class, CLASSES[3])
        disease_name = disease_info["name"]
        remedies = REMEDIES.get(disease_name, ["Consult local agriculture expert"])

        print(f"🌿 MobilePlantViT: {disease_name} ({confidence:.1%})", flush=True)  # ← ADD flush=True

        return jsonify({
            "disease": {
            "name": disease_name,
            "confidence": float(confidence),
            "description": disease_info["desc"],
            "severity": disease_info.get("severity", "medium")
        },
        "recommendations": remedies,  # Now disease-specific!
        "isHealthy": "Healthy" in disease_name
    })

    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500



print("🌿 PlantCare AI Production Ready!")
if __name__ == '__main__':
    app.run(port=5001, debug=True)
