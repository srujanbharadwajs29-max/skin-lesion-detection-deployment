import torch
from PIL import Image
from transformers import CLIPModel, CLIPProcessor

MODEL_NAME = "openai/clip-vit-base-patch32"

print("Loading CLIP model...")

device = "cuda" if torch.cuda.is_available() else "cpu"

processor = CLIPProcessor.from_pretrained(MODEL_NAME)
model = CLIPModel.from_pretrained(MODEL_NAME).to(device)
model.eval()

print(f"CLIP loaded successfully on {device}!")


def check_image(image_path):
    image = Image.open(image_path).convert("RGB")

    labels = [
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

    inputs = processor(
        text=labels,
        images=image,
        return_tensors="pt",
        padding=True
    ).to(device)

    with torch.no_grad():
        outputs = model(**inputs)
        probabilities = outputs.logits_per_image.softmax(dim=1)[0]

    for label, probability in zip(labels, probabilities):
        print(f"{label}: {probability.item():.4f}")


if __name__ == "__main__":
    image_path = input("Enter the image path: ").strip().strip('"')
    check_image(image_path)