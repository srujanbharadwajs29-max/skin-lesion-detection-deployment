import io
import torch
from PIL import Image
from transformers import CLIPModel, CLIPProcessor

MODEL_NAME = "openai/clip-vit-base-patch32"

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

LABELS = [
    "a dermoscopic photograph of a human skin lesion",
    "a close-up clinical photograph of human skin",
    "a photograph of a leaf",
    "a photograph of a flower",
    "a photograph of an animal",
    "a photograph of food",
    "a photograph of a building",
    "a photograph of an everyday object",
    "a landscape photograph",
]

print("Loading CLIP image screening model...")

processor = CLIPProcessor.from_pretrained(MODEL_NAME)
model = CLIPModel.from_pretrained(MODEL_NAME).to(DEVICE)
model.eval()

print("CLIP image screening model ready!")


def is_skin_lesion_image(image_bytes: bytes):
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

    inputs = processor(
        text=LABELS,
        images=image,
        return_tensors="pt",
        padding=True,
    ).to(DEVICE)

    with torch.no_grad():
        outputs = model(**inputs)
        probabilities = outputs.logits_per_image.softmax(dim=1)[0]

    skin_score = probabilities[0].item() + probabilities[1].item()

    return skin_score >= 0.50, skin_score